-- Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission.
-- ApnaDukan: online database setup for Supabase (free plan).
-- Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- Safe to run again later.
-- BEFORE RUNNING: in the SQL Editor, change owner@example.com on the last line to your own admin e-mail.
-- (Change it there, not in this file: this file is uploaded with the website.)

-- 1. One table holds products, orders, invoices, complaints, settings and bill counters
create table if not exists public.ad_docs (
  coll       text        not null,             -- products | orders | invoices | complaints | settings | counters
  id         text        not null,             -- product id, order / invoice number, 'settings', 'INV2026' …
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);

-- 2. Who may use the back office (add one row per admin / staff e-mail)
create table if not exists public.ad_admins (email text primary key);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ad_admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- 3. Security: shoppers can read only the catalogue and shop settings. Admins can do everything.
alter table public.ad_docs   enable row level security;
alter table public.ad_admins enable row level security;

drop policy if exists "shoppers read catalogue" on public.ad_docs;
create policy "shoppers read catalogue" on public.ad_docs for select to anon, authenticated
  using (coll in ('products', 'settings'));

drop policy if exists "admins do everything" on public.ad_docs;
create policy "admins do everything" on public.ad_docs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.ad_docs to anon;
grant select, insert, update, delete on public.ad_docs to authenticated;

-- 3b. Abuse limits: nobody can flood the shop with fake orders or complaints from a script.
--     Each attempt is counted per internet connection (IP) and per mobile number for an hour. Only a scrambled
--     (md5) form of the IP or mobile is kept, and only for a day. Admins are never limited.
--     The ad_rate table has row level security and no policies, so only the functions below can touch it.
create table if not exists public.ad_rate (
  bucket text        not null,
  at     timestamptz not null default now()
);
create index if not exists ad_rate_bucket_at on public.ad_rate (bucket, at);
alter table public.ad_rate enable row level security;
revoke all on public.ad_rate from anon, authenticated;

-- the shopper's IP, as Supabase's gateway reports it ('' when unknown, e.g. in the SQL Editor)
create or replace function public.client_ip() returns text
language sql stable set search_path = public as $$
  select trim(coalesce(
    nullif((nullif(current_setting('request.headers', true), '')::json) ->> 'cf-connecting-ip', ''),
    split_part(coalesce((nullif(current_setting('request.headers', true), '')::json) ->> 'x-forwarded-for', ''), ',', 1)));
$$;

-- refuses with TOO_MANY:<action> once p_ident has done p_action p_max times within p_window
create or replace function public.rate_check(p_action text, p_ident text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = public as $$
declare
  b text;
  n int;
begin
  if coalesce(p_ident, '') = '' or public.is_admin() then return; end if;
  b := p_action || ':' || md5(p_action || ':' || p_ident);
  perform pg_advisory_xact_lock(hashtext(b));             -- two attempts at the same moment are counted one after the other
  if random() < 0.02 then delete from ad_rate where at < now() - interval '1 day'; end if;
  select count(*) into n from ad_rate where bucket = b and at > now() - p_window;
  if n >= p_max then raise exception 'TOO_MANY:%', p_action; end if;
  insert into ad_rate (bucket) values (b);
end $$;

-- internal helpers: shoppers can't call them directly (Supabase grants new functions to anon by default)
revoke all on function public.client_ip() from public, anon, authenticated;
revoke all on function public.rate_check(text, text, int, interval) from public, anon, authenticated;

-- 4. Placing an order: next ORD number + stock taken off in one safe step.
--    The bill is worked out HERE from the catalogue and the shop's delivery settings: prices, pack sizes, GST,
--    delivery charge and total are never taken from the shopper's browser, and only known fields are kept,
--    so nobody can order at a made-up price or slip HTML into the back office.
create or replace function public.place_order(o jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  y          text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  n          int;
  no         text;
  l          jsonb;
  p          jsonb;
  v          jsonb;
  s          jsonb;
  c          jsonb := coalesce(o -> 'customer', '{}'::jsonb);
  dz         text := coalesce(o #>> '{delivery,zone}', '');
  vi         int;
  nv         int;
  qty        numeric;
  m          numeric;
  price      numeric;
  mrp        numeric;
  g          numeric;
  sub        numeric := 0;
  mrp_t      numeric := 0;
  qty_t      numeric := 0;
  fee        numeric;
  free_above numeric;
  extra      numeric;
  igst_on    boolean;
  blines     jsonb := '[]'::jsonb;
  brows      jsonb := '[]'::jsonb;
  slabs      jsonb;
  tb         numeric;
  tx         numeric;
  cg         numeric;
  sg         numeric;
  ig         numeric;
  exact      numeric;
  total      numeric;
  eta        text;
  mins       numeric;       -- delivery time for this city order
  late_mins  numeric;
  ist        timestamp := now() at time zone 'Asia/Kolkata';
  op         text;
  cl         text;
  opens      timestamp;     -- the next opening, when the shop is closed now (as AD.clockStart()); otherwise null
  arrives    timestamp;
begin
  if jsonb_typeof(o -> 'lines') is distinct from 'array' or jsonb_array_length(o -> 'lines') = 0 or jsonb_array_length(o -> 'lines') > 100 then
    raise exception 'BAD_ORDER: no products';
  end if;
  if coalesce(o ->> 'key', '') !~ '^[0-9a-f]{20,64}$' then raise exception 'BAD_ORDER: missing key'; end if;
  if coalesce(length(trim(c ->> 'name')), 0) < 2 or coalesce(c ->> 'phone', '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'BAD_ORDER: name and mobile number are needed';
  end if;
  -- a real name, as AD.personName() checks it in the browser: no digits, and no symbols other than . ' and -
  if trim(c ->> 'name') ~ '[[:digit:]]' or regexp_replace(trim(c ->> 'name'), '[.'' -]', '', 'g') ~ '[[:punct:]]' or length(trim(c ->> 'name')) > 60 then
    raise exception 'BAD_ORDER: name (letters only, no numbers or symbols)';
  end if;
  if coalesce(c ->> 'pincode', '') !~ '^[1-8][0-9]{5}$' then raise exception 'BAD_ORDER: pincode'; end if;
  if coalesce(o #>> '{payment,mode}', '') not in ('UPI', 'COD', 'Card', 'UPI-Online') then raise exception 'BAD_ORDER: payment mode'; end if;
  if dz not in ('local', 'state', 'india') then raise exception 'BAD_ORDER: delivery zone'; end if;
  -- abuse limits (3b): at most 20 orders an hour from one connection and 5 an hour for one mobile number.
  -- An order that fails later is rolled back with its count, so only placed orders count.
  perform public.rate_check('order-ip', public.client_ip(), 20, interval '1 hour');
  perform public.rate_check('order-mobile', c ->> 'phone', 5, interval '1 hour');
  select data into s from ad_docs where coll = 'settings' and id = 'settings';
  s := coalesce(s, '{}'::jsonb);
  if o #>> '{payment,mode}' = 'UPI-Online' and coalesce(s ->> 'upiId', '') !~ '^[a-zA-Z0-9._-]{2,255}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$' then
    raise exception 'BAD_ORDER: online UPI payment is switched off';
  end if;

  for l in select * from jsonb_array_elements(o -> 'lines') loop
    select data into p from ad_docs where coll = 'products' and id = l ->> 'pid' for update;
    if p is null or coalesce((p ->> 'active')::boolean, true) = false then raise exception 'PRODUCT_GONE:%', left(coalesce(l ->> 'name', 'A product'), 80); end if;
    -- expired stock can't be sold: the expiry date the shop entered (Admin → Products) has passed, in Indian time
    if coalesce(p #>> '{info,exp}', '') ~ '^\d{4}-\d{2}-\d{2}$' and (p #>> '{info,exp}')::date < (now() at time zone 'Asia/Kolkata')::date then
      raise exception 'EXPIRED:%', left(coalesce(p ->> 'name', 'A product'), 80);
    end if;
    qty := (l ->> 'qty')::numeric;
    if qty is null or qty <= 0 or qty > 999 or qty <> trunc(qty) then raise exception 'BAD_ORDER: quantity'; end if;
    -- the pack size, picked the way AD.vOf() picks it in js/utils.js
    nv := case when jsonb_typeof(p -> 'variants') = 'array' then jsonb_array_length(p -> 'variants') else 0 end;
    vi := coalesce((l ->> 'vi')::int, 0);
    if nv > 0 then vi := least(greatest(vi, 0), nv - 1); v := p -> 'variants' -> vi;
    else vi := 0; v := jsonb_build_object('l', '1 ' || coalesce(p ->> 'unit', ''), 'm', 1); end if;
    m := (v ->> 'm')::numeric;
    if m is null or m <= 0 then raise exception 'BAD_ORDER: pack size'; end if;
    -- price and MRP exactly as AD.vPrice() / AD.vMrp() work them out in the browser (same floating-point maths)
    price := greatest(0, floor((p ->> 'price')::float8 * (v ->> 'm')::float8 * (1 - coalesce((v ->> 'd')::float8, 0) / 100) + 0.5))::numeric;
    mrp   := greatest(floor((p ->> 'mrp')::float8 * (v ->> 'm')::float8 + 0.5)::numeric, price);
    g     := coalesce((p ->> 'gst')::numeric, 0);
    if (l ->> 'price')::numeric is distinct from price then raise exception 'PRICE_CHANGED:%', p ->> 'name'; end if;
    if coalesce(s ->> 'perishLocal', 'true') = 'true' and dz <> 'local' and p ->> 'cat' = 'veg' then raise exception 'LOCAL_ONLY:%', p ->> 'name'; end if;
    if (p ->> 'stock')::numeric + 0.000001 < qty * m then raise exception 'NO_STOCK:%', p ->> 'name'; end if;
    update ad_docs set data = jsonb_set(data, '{stock}', to_jsonb(round((p ->> 'stock')::numeric - qty * m, 3))), updated_at = now()
      where coll = 'products' and id = l ->> 'pid';

    blines := blines || jsonb_build_array(jsonb_build_object('pid', l ->> 'pid', 'vi', vi, 'sku', p ->> 'sku', 'name', p ->> 'name', 'label', v ->> 'l',
      'm', m, 'unit', p ->> 'unit', 'qty', qty, 'price', price, 'mrp', mrp, 'gst', g));
    -- one bill row, as computeBill() in js/utils.js makes it (no discounts on online orders; prices include GST)
    brows := brows || jsonb_build_array(jsonb_build_object('pid', l ->> 'pid', 'vi', vi, 'sku', p ->> 'sku', 'name', p ->> 'name', 'label', v ->> 'l',
      'm', m, 'unit', p ->> 'unit', 'qty', qty, 'price', price, 'mrp', mrp, 'gst', g,
      'gross', price * qty, 'lineDisc', 0, 'afterLine', price * qty, 'mrpTotal', round(mrp * qty, 2), 'billShare', 0, 'net', price * qty,
      'taxable', round(price * qty / (1 + g / 100), 2), 'tax', round(price * qty - price * qty / (1 + g / 100), 2)));
    sub   := sub + price * qty;
    mrp_t := mrp_t + mrp * qty;
    qty_t := qty_t + qty;
  end loop;

  -- delivery charge for the zone, as AD.deliveryZone() sets it: free once the order reaches the zone's limit
  fee        := coalesce((s ->> case dz when 'local' then 'deliveryFee' when 'state' then 'stateFee' else 'indiaFee' end)::numeric,
                         case dz when 'local' then 30 when 'state' then 49 else 99 end);
  free_above := coalesce((s ->> case dz when 'local' then 'freeAbove' when 'state' then 'stateFreeAbove' else 'indiaFreeAbove' end)::numeric,
                         case dz when 'local' then 499 when 'state' then 999 else 1999 end);
  extra   := case when sub >= free_above then 0 else fee end;
  igst_on := dz = 'india';                       -- another state: IGST instead of CGST + SGST

  select coalesce(jsonb_agg(jsonb_build_object('rate', x.rate, 'taxable', round(x.tbu, 2),
           'cgst', case when igst_on then 0 else round(x.txu / 2, 2) end, 'sgst', case when igst_on then 0 else round(x.txu / 2, 2) end,
           'igst', case when igst_on then round(x.txu, 2) else 0 end, 'tax', round(x.txu, 2)) order by x.rate), '[]'::jsonb)
    into slabs
    from (select (r ->> 'gst')::numeric as rate,
                 sum((r ->> 'gross')::numeric / (1 + (r ->> 'gst')::numeric / 100)) as tbu,
                 sum((r ->> 'gross')::numeric - (r ->> 'gross')::numeric / (1 + (r ->> 'gst')::numeric / 100)) as txu
            from jsonb_array_elements(brows) as r group by 1) as x;
  select coalesce(sum((e ->> 'taxable')::numeric), 0), coalesce(sum((e ->> 'tax')::numeric), 0), coalesce(sum((e ->> 'cgst')::numeric), 0),
         coalesce(sum((e ->> 'sgst')::numeric), 0), coalesce(sum((e ->> 'igst')::numeric), 0)
    into tb, tx, cg, sg, ig
    from jsonb_array_elements(slabs) as e;
  exact := round(sub + extra, 2);
  total := floor(exact + 0.5);
  -- the shopper must have seen this same total: if a price or the delivery charge changed meanwhile, ask them to check again
  if (o #>> '{t,total}')::numeric is distinct from total then raise exception 'TOTAL_CHANGED'; end if;

  insert into ad_docs (coll, id, data) values ('counters', 'ORD' || y, '0') on conflict do nothing;
  update ad_docs set data = to_jsonb((data #>> '{}')::int + 1), updated_at = now()
    where coll = 'counters' and id = 'ORD' || y
    returning (data #>> '{}')::int into n;
  no := 'ORD-' || y || '-' || lpad(n::text, 4, '0');

  mins := coalesce(nullif((s ->> 'etaMins')::numeric, 0), 20);   -- the same everywhere in the city
  op := coalesce(s ->> 'openTime', '07:00');
  cl := coalesce(s ->> 'closeTime', '22:00');
  if dz = 'local' and op ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and cl ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    if op::time < cl::time and (ist::time < op::time or ist::time >= cl::time) then
      opens := ist::date + case when ist::time >= cl::time then 1 else 0 end + op::time;
      arrives := opens + mins * interval '1 minute';
    end if;
  end if;
  late_mins := coalesce((s ->> 'lateFreeMins')::numeric, 30);   -- a late order is free after this long

  eta := case dz when 'local' then mins::text || ' mins'
                 when 'state' then coalesce(s ->> 'stateEta', '1–2 days') else coalesce(s ->> 'indiaEta', '3–6 days') end;
  o := jsonb_build_object(
    'id', left(coalesce(o ->> 'id', ''), 40), 'key', o ->> 'key', 'no', no, 'kind', 'order', 'source', 'Online',
    'date', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'customer', jsonb_build_object(
      'name', left(trim(c ->> 'name'), 80), 'phone', c ->> 'phone',
      'email', case when coalesce(c ->> 'email', '') ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' then left(lower(c ->> 'email'), 120) else '' end,
      'address', left(coalesce(c ->> 'address', ''), 400), 'pincode', c ->> 'pincode', 'area', left(coalesce(c ->> 'area', ''), 100),
      'city', left(coalesce(c ->> 'city', ''), 100), 'state', left(coalesce(c ->> 'state', ''), 60), 'street', left(coalesce(c ->> 'street', ''), 300),
      'account', case when coalesce(c ->> 'account', '') ~ '^[6-9][0-9]{9}$' then c ->> 'account' else '' end),
    'lines', blines,
    't', jsonb_build_object('rows', brows, 'count', jsonb_array_length(blines), 'qty', round(qty_t, 3), 'mrpTotal', round(mrp_t, 2),
      'gross', round(sub, 2), 'itemDisc', 0, 'subtotal', round(sub, 2), 'billDisc', 0, 'extra', extra,
      'taxable', tb, 'cgst', cg, 'sgst', sg, 'igst', ig, 'inter', igst_on, 'tax', tx, 'slabs', slabs,
      'exact', exact, 'roundOff', round(total - exact, 2), 'total', total, 'savings', round(greatest(0, mrp_t - sub), 2)),
    -- online UPI: the customer pays the shop's UPI ID and sends the reference with upi_submit(); staff confirm it
    'payment', case when o #>> '{payment,mode}' = 'UPI-Online'
                    then jsonb_build_object('mode', 'UPI-Online', 'status', 'Awaiting', 'amount', total)
                    else jsonb_build_object('mode', o #>> '{payment,mode}') end,
    'delivery', jsonb_build_object('zone', dz, 'eta', eta,
      'label', case dz when 'local' then 'Express · ' || coalesce(s ->> 'city', 'Pune') when 'state' then 'Across ' || left(coalesce(c ->> 'state', ''), 60) else 'All India' end,
      'etaLong', case when dz <> 'local' then 'in ' || eta
                      when opens is null then 'in about ' || mins::text || ' minutes'
                      else 'by about ' || to_char(arrives, 'FMHH12:MI am') || case when arrives::date > ist::date then ' tomorrow' else '' end end)
      -- placed while the shop is closed: the delivery clock starts at the next opening
      || case when opens is null then '{}'::jsonb
              else jsonb_build_object('startAt', (extract(epoch from opens at time zone 'Asia/Kolkata') * 1000)::bigint) end,
    -- the shop's promise for its own city: a late order is free (js/track.js). Stamped now, so later setting changes don't touch it
    'promise', case when dz = 'local' and late_mins > 0
                    then jsonb_build_object('freeAfterMins', late_mins)
                         || case when coalesce((s ->> 'lateFreeMax')::numeric, 600) > 0   -- free up to this many rupees (0 = no limit)
                                 then jsonb_build_object('freeUpTo', coalesce((s ->> 'lateFreeMax')::numeric, 600)) else '{}'::jsonb end
                    else null end,
    'status', 'Pending', 'invoiceNo', null,
    'history', jsonb_build_array(jsonb_build_object('s', 'Pending', 'at', (extract(epoch from now()) * 1000)::bigint)))
    -- demo mode (Shop settings): the order is stamped TEST for good, like AD.db.addOrder() does offline
    || case when coalesce((s ->> 'demoMode')::boolean, false) then jsonb_build_object('demo', true) else '{}'::jsonb end;
  insert into ad_docs (coll, id, data) values ('orders', no, o);
  return o;
end $$;

-- 4b. A shopper cancels their own order (checked with its private key), free of charge, until it leaves the shop:
--     not once it is shipped / out for delivery / delivered, or turned into a GST bill. The stock goes back.
create or replace function public.cancel_my_order(p_no text, p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  o jsonb;
  l jsonb;
  r jsonb;
  owed numeric;
begin
  select data into o from ad_docs where coll = 'orders' and id = p_no for update;
  if o is null or coalesce(o ->> 'key', '') = '' or o ->> 'key' <> coalesce(p_key, '') then raise exception 'CANT_CANCEL: we could not find that order'; end if;
  if o ->> 'status' not in ('Pending', 'Packed') or coalesce(o ->> 'invoiceNo', '') <> ''
     or exists (select 1 from jsonb_array_elements(coalesce(o -> 'history', '[]'::jsonb)) h where h ->> 's' in ('Shipped', 'Out for delivery')) then
    raise exception 'CANT_CANCEL: this order has already left the shop. Please call the shop to cancel it';
  end if;
  for l in select * from jsonb_array_elements(coalesce(o -> 'lines', '[]'::jsonb)) loop
    update ad_docs set data = jsonb_set(data, '{stock}', to_jsonb(round((data ->> 'stock')::numeric + (l ->> 'qty')::numeric * coalesce((l ->> 'm')::numeric, 1), 3))), updated_at = now()
      where coll = 'products' and id = l ->> 'pid';
  end loop;
  -- paid online already: the money is owed back
  if o #>> '{payment,mode}' = 'UPI-Online' and o #>> '{payment,status}' in ('Submitted', 'Paid') then
    -- less what was refunded before for single cancelled products (the same rule as owe() in js/track.js)
    r := case when jsonb_typeof(o -> 'refund') = 'object' then o -> 'refund' end;
    if jsonb_typeof(o -> 'refunded') is distinct from 'array' then o := o - 'refunded'; end if;
    owed := coalesce((o #>> '{payment,amount}')::numeric, (o #>> '{t,total}')::numeric) - coalesce((r ->> 'amount')::numeric, 0)
      - coalesce((select sum((x ->> 'amount')::numeric) from jsonb_array_elements(coalesce(o -> 'refunded', '[]'::jsonb)) x), 0);
    if owed > 0 and r is not null and r ->> 'status' <> 'Done' then
      o := o || jsonb_build_object('refund', r || jsonb_build_object('amount', (r ->> 'amount')::numeric + owed));
    elsif owed > 0 then
      if r is not null then o := o || jsonb_build_object('refunded', coalesce(o -> 'refunded', '[]'::jsonb) || jsonb_build_array(r)); end if;
      o := o || jsonb_build_object('refund', jsonb_build_object('amount', owed, 'status', 'Due', 'at', (extract(epoch from now()) * 1000)::bigint));
    end if;
  end if;
  o := o || jsonb_build_object('status', 'Cancelled', 'cancelledBy', 'customer',
    'history', coalesce(o -> 'history', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('s', 'Cancelled', 'at', (extract(epoch from now()) * 1000)::bigint, 'by', 'customer')));
  update ad_docs set data = o, updated_at = now() where coll = 'orders' and id = p_no;
  return o;
end $$;
revoke all on function public.cancel_my_order(text, text) from public;
grant execute on function public.cancel_my_order(text, text) to anon, authenticated;

-- 4c. Online UPI: after paying the shop's UPI ID, the shopper sends the 12-digit UPI reference (UTR) for their order
--     (checked with its private key). Staff then check it arrived in the shop's UPI app and mark it Paid.
create or replace function public.upi_submit(p_no text, p_key text, p_utr text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o jsonb;
begin
  select data into o from ad_docs where coll = 'orders' and id = p_no for update;
  if o is null or coalesce(o ->> 'key', '') = '' or o ->> 'key' <> coalesce(p_key, '') then raise exception 'UPI: we could not find that order'; end if;
  if coalesce(p_utr, '') !~ '^[0-9]{12}$' then raise exception 'UPI: the UPI reference is the 12-digit number in your UPI app'; end if;
  if o #>> '{payment,mode}' is distinct from 'UPI-Online' or o ->> 'status' = 'Cancelled'
     or coalesce(o #>> '{payment,status}', '') not in ('Awaiting', 'NotReceived') then raise exception 'UPI: this order is not waiting for a payment'; end if;
  if exists (select 1 from ad_docs where coll = 'orders' and id <> p_no and data #>> '{payment,utr}' = p_utr) then
    raise exception 'UPI: that UPI reference is already used for another order';
  end if;
  o := jsonb_set(o, '{payment}', (o -> 'payment') || jsonb_build_object('status', 'Submitted', 'utr', p_utr, 'at', (extract(epoch from now()) * 1000)::bigint));
  update ad_docs set data = o, updated_at = now() where coll = 'orders' and id = p_no;
  return o;
end $$;
revoke all on function public.upi_submit(text, text, text) from public;
grant execute on function public.upi_submit(text, text, text) to anon, authenticated;

-- 4d. Live GPS of the delivery boy (js/gps.js, rider.html). He opens a private link and chooses to share his location.
--     Only his last position is kept, never a trail. It is deleted when the order is delivered, cancelled, removed or given
--     to another delivery boy, and only the customer who placed that order can read it, while it is out for delivery.
--     The table has row level security and no policies, so only the functions below can touch it.
create table if not exists public.ad_rider (
  order_no text primary key,
  key      text not null,                      -- in his link; never part of the order, which the customer can read
  lat      double precision,
  lng      double precision,
  acc      real,                               -- accuracy in metres
  at       timestamptz
);
alter table public.ad_rider enable row level security;
revoke all on public.ad_rider from anon, authenticated;

create or replace function public.rider_clean() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.coll = 'orders' then
    if tg_op = 'DELETE' then delete from ad_rider where order_no = old.id;
    elsif new.data ->> 'status' in ('Delivered', 'Cancelled') or new.data #>> '{rider,phone}' is distinct from old.data #>> '{rider,phone}' then
      delete from ad_rider where order_no = old.id;
    end if;
  end if;
  return null;
end $$;
drop trigger if exists ad_rider_clean on public.ad_docs;
create trigger ad_rider_clean after update or delete on public.ad_docs for each row execute function public.rider_clean();

-- staff: the key for the private link of this order's delivery boy
create or replace function public.rider_link(p_no text) returns text
language plpgsql security definer set search_path = public as $$
declare
  o jsonb;
  k text;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select data into o from ad_docs where coll = 'orders' and id = p_no;
  if o is null or o ->> 'status' in ('Delivered', 'Cancelled') or coalesce(o #>> '{rider,phone}', '') = '' then raise exception 'This order has no delivery boy on the way'; end if;
  insert into ad_rider (order_no, key) values (p_no, replace(gen_random_uuid()::text, '-', '')) on conflict (order_no) do nothing;
  select key into k from ad_rider where order_no = p_no;
  return k;
end $$;

-- the delivery boy's page: where the order goes, and (once he shares it, and only while it is out for delivery) his position
create or replace function public.rider_ping(p_no text, p_key text, p_lat double precision default null, p_lng double precision default null, p_acc real default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  o      jsonb;
  is_out boolean;
begin
  if not exists (select 1 from ad_rider where order_no = p_no and key = p_key) then return jsonb_build_object('state', 'bad'); end if;
  select data into o from ad_docs where coll = 'orders' and id = p_no;
  if o is null then return jsonb_build_object('state', 'bad'); end if;
  if o ->> 'status' in ('Delivered', 'Cancelled') then return jsonb_build_object('state', 'done'); end if;
  is_out := o ->> 'status' = 'Packed' and exists (select 1 from jsonb_array_elements(coalesce(o -> 'history', '[]'::jsonb)) h where h ->> 's' = 'Out for delivery');
  if is_out and p_lat between 6 and 38 and p_lng between 68 and 98 then     -- inside India
    update ad_rider set lat = p_lat, lng = p_lng, acc = p_acc, at = now() where order_no = p_no;
  end if;
  return jsonb_build_object('state', case when is_out then 'out' else 'wait' end,
    'name', o #>> '{customer,name}', 'phone', o #>> '{customer,phone}', 'address', o #>> '{customer,address}');
end $$;

-- the customer: where he is now (checked with the order's private key); null when he isn't sharing
create or replace function public.rider_where(p_no text, p_key text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('lat', r.lat, 'lng', r.lng, 'acc', r.acc, 'age', round(extract(epoch from now() - r.at)))
    from ad_rider r join ad_docs d on d.coll = 'orders' and d.id = r.order_no
   where r.order_no = p_no and coalesce(p_key, '') <> '' and d.data ->> 'key' = p_key and d.data ->> 'status' = 'Packed'
     and r.at > now() - interval '10 minutes';
$$;
revoke all on function public.rider_clean() from public, anon, authenticated;
revoke all on function public.rider_link(text) from public, anon;
revoke all on function public.rider_ping(text, text, double precision, double precision, real) from public;
revoke all on function public.rider_where(text, text) from public;
grant execute on function public.rider_link(text) to authenticated;
grant execute on function public.rider_ping(text, text, double precision, double precision, real) to anon, authenticated;
grant execute on function public.rider_where(text, text) to anon, authenticated;

-- 5. A shopper reads back only their own orders, using the private key saved on their phone
create or replace function public.my_orders(keys text[]) returns setof jsonb
language sql stable security definer set search_path = public as $$
  select data from ad_docs where coll = 'orders' and data ->> 'key' = any (keys[1:10]) order by id desc;
$$;

-- 6. Stock changes from the billing counter (admins only)
create or replace function public.adjust_stock(lines jsonb, sign int) returns void
language plpgsql security definer set search_path = public as $$
declare l jsonb;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  for l in select * from jsonb_array_elements(lines) loop
    update ad_docs set data = jsonb_set(data, '{stock}', to_jsonb(greatest(0, round((data ->> 'stock')::numeric
        + sign * (l ->> 'qty')::numeric * coalesce((l ->> 'm')::numeric, 1), 3)))), updated_at = now()
      where coll = 'products' and id = l ->> 'pid';
  end loop;
end $$;

-- 7. Complaints: a shopper can complain only about an order placed from their own phone (checked with the
--    order's private key). Name and mobile are copied from the order, so nobody can complain as someone else.
create or replace function public.raise_complaint(c jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  y   text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  n   int;
  no  text;
  o   jsonb;
  its jsonb;
begin
  if coalesce(c ->> 'key', '') !~ '^[0-9a-f]{20,64}$' then raise exception 'BAD_COMPLAINT: missing key'; end if;
  if coalesce(length(trim(c ->> 'msg')), 0) < 10 then raise exception 'BAD_COMPLAINT: please describe the problem in a few words'; end if;
  if length(c ->> 'msg') > 2000 then raise exception 'BAD_COMPLAINT: please keep the description under 2000 characters'; end if;
  if coalesce(length(c ->> 'type'), 0) = 0 or length(c ->> 'type') > 60 then raise exception 'BAD_COMPLAINT: choose what went wrong'; end if;
  if coalesce(length(c ->> 'photo'), 0) > 600000 then raise exception 'BAD_COMPLAINT: the photo is too large'; end if;
  if coalesce(c ->> 'photo', '') <> '' and c ->> 'photo' !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' then raise exception 'BAD_COMPLAINT: photo'; end if;
  if jsonb_typeof(coalesce(c -> 'items', '[]')) is distinct from 'array' or jsonb_array_length(coalesce(c -> 'items', '[]')) > 100 then
    raise exception 'BAD_COMPLAINT: items';
  end if;
  -- abuse limits (3b): at most 10 complaints an hour from one connection
  perform public.rate_check('complaint-ip', public.client_ip(), 10, interval '1 hour');

  select data into o from ad_docs where coll = 'orders' and id = c ->> 'orderNo';
  if o is null or coalesce(o ->> 'key', '') = '' or o ->> 'key' <> coalesce(c ->> 'orderKey', '') then
    raise exception 'BAD_COMPLAINT: we could not find that order';
  end if;
  if (select count(*) from ad_docs where coll = 'complaints' and data ->> 'orderNo' = c ->> 'orderNo') >= 5 then
    raise exception 'BAD_COMPLAINT: this order already has 5 complaints. Please call the shop';
  end if;
  -- the items come from the order itself (only the ones the shopper ticked), never as typed by the browser
  select coalesce(jsonb_agg(jsonb_build_object('pid', ol ->> 'pid', 'name', ol ->> 'name', 'label', coalesce(ol ->> 'label', ''),
           'qty', case when coalesce(ol ->> 'qty', '') ~ '^[0-9]+(\.[0-9]+)?$' then (ol ->> 'qty')::numeric else 1 end, 'vi', ol -> 'vi') order by ix), '[]'::jsonb)
    into its
    from jsonb_array_elements(coalesce(o -> 'lines', '[]'::jsonb)) with ordinality as ordl(ol, ix)
   where exists (select 1 from jsonb_array_elements(coalesce(c -> 'items', '[]'::jsonb)) as ci(it)
                  where it ->> 'pid' = ol ->> 'pid' and coalesce(it ->> 'label', '') = coalesce(ol ->> 'label', ''));

  insert into ad_docs (coll, id, data) values ('counters', 'CMP' || y, '0') on conflict do nothing;
  update ad_docs set data = to_jsonb((data #>> '{}')::int + 1), updated_at = now()
    where coll = 'counters' and id = 'CMP' || y
    returning (data #>> '{}')::int into n;
  no := 'CMP-' || y || '-' || lpad(n::text, 4, '0');

  c := jsonb_build_object(
    'no', no, 'key', c ->> 'key', 'orderNo', c ->> 'orderNo', 'type', c ->> 'type',
    'want', case when c ->> 'want' in ('Refund', 'Replacement', 'Just letting you know') then c ->> 'want' else '' end,
    'items', its, 'msg', trim(c ->> 'msg'), 'photo', coalesce(c ->> 'photo', ''),
    'customer', jsonb_build_object('name', o #>> '{customer,name}', 'phone', o #>> '{customer,phone}', 'account', o #>> '{customer,account}'),
    'status', 'Open', 'reply', '',
    'date', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'history', jsonb_build_array(jsonb_build_object('s', 'Open', 'at', (extract(epoch from now()) * 1000)::bigint)));
  insert into ad_docs (coll, id, data) values ('complaints', no, c);
  return c;
end $$;

-- 8. A shopper reads back only their own complaints (and the shop's reply), using the key saved on their phone
create or replace function public.my_complaints(keys text[]) returns setof jsonb
language sql stable security definer set search_path = public as $$
  select data from ad_docs where coll = 'complaints' and data ->> 'key' = any (keys[1:20]) order by id desc;
$$;

revoke all on function public.raise_complaint(jsonb)   from public;
revoke all on function public.my_complaints(text[])    from public;
grant execute on function public.raise_complaint(jsonb)   to anon, authenticated;
grant execute on function public.my_complaints(text[])    to anon, authenticated;

revoke all on function public.place_order(jsonb)       from public;
revoke all on function public.my_orders(text[])        from public;
revoke all on function public.adjust_stock(jsonb, int) from public;
revoke all on function public.is_admin()               from public;
grant execute on function public.place_order(jsonb)       to anon, authenticated;
grant execute on function public.my_orders(text[])        to anon, authenticated;
grant execute on function public.adjust_stock(jsonb, int) to authenticated;
grant execute on function public.is_admin()               to anon, authenticated;

-- 9. Sending bills automatically (used by netlify/functions/send-bill.mjs, which emails / SMSes the bill).
--    A shopper can trigger only their own order (checked with its private key), at most twice per channel;
--    bills made at the counter need an admin login. The recipient always comes from the bill itself.
create or replace function public.bill_send(p_action text, p_coll text, p_no text, p_key text, p_channel text,
                                            p_to text default '', p_force boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d      jsonb;
  st     jsonb;
  adm    boolean := public.is_admin();
  now_ms bigint  := (extract(epoch from now()) * 1000)::bigint;
  tries  int;
begin
  if p_coll not in ('orders', 'invoices') or p_channel not in ('email', 'sms') or p_action not in ('claim', 'release', 'done') then
    raise exception 'BAD_SEND';
  end if;
  select data into d from ad_docs where coll = p_coll and id = p_no for update;
  if d is null then return jsonb_build_object('error', 'not_found'); end if;
  if not adm and (p_coll <> 'orders' or coalesce(d ->> 'key', '') = '' or d ->> 'key' <> coalesce(p_key, '')) then
    return jsonb_build_object('error', 'forbidden');
  end if;
  if p_action = 'claim' then
    tries := coalesce((d #>> array['autoTries', p_channel])::int, 0);
    if d #> array['autoSent', p_channel] is not null and not (adm and p_force) then return jsonb_build_object('error', 'already_sent'); end if;
    if not adm and tries >= 2 then return jsonb_build_object('error', 'already_sent'); end if;
    update ad_docs set data = jsonb_set(jsonb_set(data, '{autoSent}', coalesce(data -> 'autoSent', '{}'::jsonb) || jsonb_build_object(p_channel, now_ms)),
                                        '{autoTries}', coalesce(data -> 'autoTries', '{}'::jsonb) || jsonb_build_object(p_channel, tries + 1)),
                       updated_at = now()
      where coll = p_coll and id = p_no;
    select data into st from ad_docs where coll = 'settings' and id = 'settings';
    return jsonb_build_object('doc', d - 'key', 'settings', coalesce(st, '{}'::jsonb));
  elsif p_action = 'release' then        -- sending failed: allow another try
    update ad_docs set data = jsonb_set(data, '{autoSent}', coalesce(data -> 'autoSent', '{}'::jsonb) - p_channel), updated_at = now()
      where coll = p_coll and id = p_no;
  else                                   -- sent: note it on the bill (staff see it in the bill window)
    if d #> array['autoSent', p_channel] is null or jsonb_array_length(coalesce(d -> 'sent', '[]'::jsonb)) >= 30 then return jsonb_build_object('ok', false); end if;
    update ad_docs set data = jsonb_set(data, '{sent}', coalesce(data -> 'sent', '[]'::jsonb) ||
                       jsonb_build_array(jsonb_build_object('via', p_channel, 'to', left(coalesce(p_to, ''), 120), 'at', now_ms, 'auto', true))), updated_at = now()
      where coll = p_coll and id = p_no;
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.bill_send(text, text, text, text, text, text, boolean) from public;
grant execute on function public.bill_send(text, text, text, text, text, text, boolean) to anon, authenticated;

-- 10. Live updates: every open screen hears about new orders, stock and price changes
do $$ begin
  alter publication supabase_realtime add table public.ad_docs;
exception when duplicate_object then null; end $$;

-- 11. YOUR ADMIN E-MAIL: change it, and use the same e-mail when you create the user in Authentication → Users
insert into public.ad_admins (email) values ('owner@example.com') on conflict do nothing;
