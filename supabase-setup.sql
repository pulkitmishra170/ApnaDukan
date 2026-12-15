-- ApnaDukan: online database setup for Supabase (free plan).
-- Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- Safe to run again later.
-- BEFORE RUNNING: in the SQL Editor, change owner@example.com on the last line to your own admin e-mail.
-- (Change it there, not in this file: this file is uploaded with the website.)

-- 1. One table holds products, orders, invoices, settings and bill counters
create table if not exists public.ad_docs (
  coll       text        not null,             -- products | orders | invoices | settings | counters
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

-- 4. Placing an order: next ORD number + stock taken off in one safe step
create or replace function public.place_order(o jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  y  text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  n  int;
  no text;
  l  jsonb;
  p  jsonb;
  need numeric;
begin
  if jsonb_typeof(o -> 'lines') is distinct from 'array' or jsonb_array_length(o -> 'lines') = 0 or jsonb_array_length(o -> 'lines') > 100 then
    raise exception 'BAD_ORDER: no products';
  end if;
  if coalesce(length(o ->> 'key'), 0) < 20 then raise exception 'BAD_ORDER: missing key'; end if;
  if coalesce(length(o #>> '{customer,name}'), 0) < 2 or coalesce(o #>> '{customer,phone}', '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'BAD_ORDER: name and mobile number are needed';
  end if;

  for l in select * from jsonb_array_elements(o -> 'lines') loop
    select data into p from ad_docs where coll = 'products' and id = l ->> 'pid' for update;
    if p is null or coalesce((p ->> 'active')::boolean, true) = false then raise exception 'PRODUCT_GONE:%', coalesce(l ->> 'name', 'A product'); end if;
    need := (l ->> 'qty')::numeric * coalesce((l ->> 'm')::numeric, 1);
    if need <= 0 then raise exception 'BAD_ORDER: quantity'; end if;
    if (p ->> 'stock')::numeric + 0.000001 < need then raise exception 'NO_STOCK:%', p ->> 'name'; end if;
    update ad_docs set data = jsonb_set(data, '{stock}', to_jsonb(round((p ->> 'stock')::numeric - need, 3))), updated_at = now()
      where coll = 'products' and id = l ->> 'pid';
  end loop;

  insert into ad_docs (coll, id, data) values ('counters', 'ORD' || y, '0') on conflict do nothing;
  update ad_docs set data = to_jsonb((data #>> '{}')::int + 1), updated_at = now()
    where coll = 'counters' and id = 'ORD' || y
    returning (data #>> '{}')::int into n;
  no := 'ORD-' || y || '-' || lpad(n::text, 4, '0');

  o := (o - 'demo' - 'edited') || jsonb_build_object(
    'no', no, 'status', 'Pending', 'invoiceNo', null, 'source', 'Online', 'kind', 'order',
    'date', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'history', jsonb_build_array(jsonb_build_object('s', 'Pending', 'at', (extract(epoch from now()) * 1000)::bigint)));
  insert into ad_docs (coll, id, data) values ('orders', no, o);
  return o;
end $$;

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

revoke all on function public.place_order(jsonb)       from public;
revoke all on function public.my_orders(text[])        from public;
revoke all on function public.adjust_stock(jsonb, int) from public;
revoke all on function public.is_admin()               from public;
grant execute on function public.place_order(jsonb)       to anon, authenticated;
grant execute on function public.my_orders(text[])        to anon, authenticated;
grant execute on function public.adjust_stock(jsonb, int) to authenticated;
grant execute on function public.is_admin()               to anon, authenticated;

-- 7. Live updates: every open screen hears about new orders, stock and price changes
do $$ begin
  alter publication supabase_realtime add table public.ad_docs;
exception when duplicate_object then null; end $$;

-- 8. YOUR ADMIN E-MAIL: change it, and use the same e-mail when you create the user in Authentication → Users
insert into public.ad_admins (email) values ('owner@example.com') on conflict do nothing;
