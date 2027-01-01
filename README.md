# ApnaDukan: *Taaza rashan, bharosemand daam*

**Version 1.2.7** · [what’s new](CHANGELOG.md)

A grocery storefront with an admin back office and a POS billing desk. It is plain HTML, CSS and JavaScript, so there is nothing to install or build.

## Run it on Windows
Double-click **`Start ApnaDukan.bat`**, or open `index.html` in Chrome or Edge.
- **Shop for customers:** `index.html`. Customers create an account (name, mobile, password, optional email) and must be logged in to place an order. Their orders, tracking and saved address stay in their account.
- **Back office for the shop only:** `admin.html` (or double-click **`Open Admin.bat`**). The shop page has no admin links and doesn't load the admin code.
  - There is no built-in login. The first time `admin.html` opens on a computer, it asks you to create the admin email and password for that computer. Only a salted hash is stored. You can change it later in **Settings → Admin login**.

### Places in Maharashtra
`js/places-mh.js` lists every Maharashtra town with its localities and villages: 1,160 towns and about 12,600 localities, taken from the India Post post-office directory.
- **Pincode lookup:** typing a pincode at checkout, at POS or in "Edit address" picks the right town and area. For example, 442403 gives Chandrapur, Babupeth, and 442907 gives Warora.
- **Chandrapur city:** covers pincodes 442401–442406.
- **Smaller towns:** Ballarpur, Warora, Brahmapuri, Rajura, Mul and the other towns are separate cities, each with its own villages.
- **Missing localities:** a ward that isn't a post office, such as Tukum or Civil Lines, can still be typed with "Other area / locality…".

### Delivery tracking
Every online order shows a live tracker in **Admin → Online orders**. It has the stage, a countdown or due date, a progress bar, each step's time, and a red **Late** tag once the order is overdue.
- **Packing checklist:** tick items off as you pack them.
- **Stage on every item:** each product line then shows where it is (Packed, In transit, Delivered).
- **Buttons:** each card has one button for the next step:
  - City orders: Mark packed → Out for delivery → Mark delivered.
  - Orders outside the city: Mark packed → Mark shipped → Out for delivery → Mark delivered.
- **Customer view:** the customer's tracker in the shop uses the same data (`js/track.js`), so it shows exactly what the shop confirmed. Steps the shop hasn't confirmed yet are estimated from the order time and the delivery zone.

### Delivery clock (20 minutes in the city)
The customer's countdown starts the moment they order, so every back-office page shows a bar with the most urgent city order: the time left, and what to do next (pack it, send it out, or mark it delivered).
- **Bar colour:** green when on schedule, orange when a step is behind, red once the order is late. In a 20-minute delivery, an order should be packed by about 5 minutes and out for delivery by 7.
- **Pop-ups:** one when an order arrives, when a step falls behind, and when it is late. Turn on **desktop alerts** in Online orders to see them while you are in another tab or program. Keep the back office open, or nothing can alert you.
- **Online orders** lists the order due first on top.
- **20 minutes everywhere in Pune:** each order is collected at the **warehouse nearest to the customer**. The order card shows which one, the distance and the ride time.
- **Warehouses:** list the ones you really have in Admin → Shop settings → *Delivery across India*, one per line (`Karve Nagar 411052`). A note under the list warns which pincodes are too far for the promised time. The starting list has 51 places that together reach all 58 Pune pincodes, and every area with a known position (`SPOT` in `js/hubs.js`), in 15 minutes: they are planned locations, not checked ones. From the Camp shop alone only 3 pincodes are reachable.
- **It is an estimate:** 5 minutes to pack and leave, then 20 km/h over 1.35 × the straight distance between the middles of the two pincode areas. Traffic, rain and large outlying pincodes (such as 411025, or 412207 around Wagholi) can take longer.
- **Far villages:** Rahu, Ashtapur, Wadebolhai, Koregaon Bhivar, Dahitane, Telewadi and Walki share Wagholi's pincode 412207 but are too far for 20 minutes, so choosing one of them gives the rest-of-Maharashtra time and charge (`FAR` in `js/data.js`). All warehouses share one stock count, so each must really hold what the shop sells.
- **Map for the customer:** the tracking page shows the warehouse, the customer's pincode area and, once out for delivery, the delivery boy (`js/map.js`). The map comes from OpenStreetMap and needs the internet.
- **Live GPS:** assign a delivery boy, then click **Live GPS link** on the order card and send him the link on WhatsApp. He opens it on his phone (`rider.html`) and presses **Share my live location**. The customer's map then marks him *live*. When his phone stops sending it shows how many minutes ago he was there, and after 5 minutes (or if he never shares) an *estimated* place. The page always says which one it is.
  - **Needs the live site:** Supabase connected, the latest `supabase-setup.sql`, and https. Offline it only works inside one browser, for trying it out.
  - **He must keep the page open on screen.** Phones stop giving a web page the location when it is in the background or the phone is locked. Opening Google Maps for directions pauses it until he comes back. Only a real phone app could avoid that.
  - **Privacy:** nothing is sent before he presses the button. Only his last position is kept, only that customer can see it, only while the order is out for delivery, and it is deleted when the order is delivered, cancelled or given to someone else.
- **Orders placed after closing** (10 pm to 7 am, Indian time) start their clock at 7 am, and the customer is told when to expect them. The late-order promise counts from then too.
- **Changing these:** Admin → Shop settings → *Delivery across India*: the time, the warehouses, and when delivery starts and stops. In live mode, run the latest `supabase-setup.sql` again first. TEST and sample orders are left out of the clock unless demo mode is on.

### Late city orders are free
If an order in the shop's own city (Pune by default) takes longer than **30 minutes**, it is free **up to ₹600**, delivery charge included. A ₹450 order costs the customer nothing; on a ₹900 order they pay ₹300.
- **Not billed yet:** the order's bill drops by the waived amount. The order card says *Don't collect any money*, or *Collect only ₹X* when the order is over the limit.
- **Already turned into a GST bill:** the bill stays as issued, and the card shows *Refund ₹X* (up to ₹600) with a **Mark refunded** button.
- **What the customer sees:** "Not with you in 30 minutes? Your order is free, up to ₹600." in the cart and at checkout. Their tracking page shows *This order is free* or *₹600 off this order*, what to pay the rider, and the refund once it is made.
- **The limit:** Admin → Shop settings → *Most a late order can be free* (0 = no limit). Like the 30 minutes, it is saved on each order when it is placed, so changing it never touches older orders.
- **When it counts:** the time runs until staff click **Mark delivered**, so click it as soon as the order is handed over.
- **Which orders:** the promise is saved on each order when it is placed, so only orders placed while it is switched on are covered.
- **Change or switch it off:** Admin → Shop settings → *Free order if a city delivery takes longer than* (0 = off).

### Delivery boys
- **Assign one to every city order:** on the order card, open *Assign a delivery boy* and enter his name and mobile. Names he has used before are suggested, along with his number. A city order can't be marked **Out for delivery** until a delivery boy is assigned. **Change delivery boy** swaps him while the order is on its way.
- **The customer sees him live:** their tracking page shows *Your delivery boy: Raju* with a button to call him, and *Delivered by Raju* afterwards. In live mode a shopper's phone checks for changes every 15 seconds while an order is on its way.

### Low-stock alerts
The back office warns you before shelves run empty:
- **Alert bar** on every back-office page: how many items are out of stock, running low, or may run out within 3 days at their recent selling speed. A red count on *Inventory & Prices* shows the same. Close the bar (×) to hide it until tomorrow; it comes back if the count changes.
- **Pop-up** the moment an item drops low or sells out (after a counter bill, an online order or a stock edit). Turn on **desktop notifications** in the reorder list to be told even while you're in another tab.
- **Reorder list** (button on the bar or the Dashboard): every item needing stock, most urgent first, with how fast it sells and how long it will last, and a suggested amount to order. Change any amount, then **Send on WhatsApp** to your supplier, **Copy list**, or download a **CSV**.
- **Restock** straight from the Dashboard; the box is filled with the suggested amount.

Settings: *Shop settings → Low-stock alert below* (10 units by default), *Warn when stock lasts under* (3 days; 0 turns this off) and *Reorder list: order enough for* (7 days). A product can have its own level: *Inventory → edit → Low-stock alert below* (for example 50 kg for rice). Selling speed comes from the last 14 days of bills and online orders.

### Sales report
Admin → **Sales Report** (also linked from the Dashboard's 7-day chart). Pick *Today*, *Yesterday*, *Last 7 days*, *This month*, *Last month*, *This financial year* (from 1 April), or any From–To dates.
- **Totals:** sales, bills, average bill, items sold and GST collected. Each one is compared with the same number of days just before (▲ / ▼ and the %).
- **Charts:** sales by hour (one day), by day (up to two months) or by month, with the average shown as a dashed line. Point at a column to see its sales and number of bills.
- **Breakdowns:** counter or online, how customers paid, by category, and the busiest hour of the day.
- **Best sellers:** the top 15 products by sales, with quantity sold, number of bills and share of sales.
- **In stock but not selling:** products with no sales in the period, the money tied up in their stock, and when each last sold.
- **Export CSV:** every product's sales for the period, plus the products that didn't sell.

Every chart has *Show as a table*. Sales are the GST bills issued (GST included, after discounts). Refunds and late-delivery waivers are in the audit export below. TEST bills are left out unless *Include TEST bills* is ticked.

### Audit export for your accountant
Admin → Invoice history → *Audit export for your accountant*. Pick the dates (or *This month*, *Last month*, *This financial year* from 1 April) and download:
- **Money ledger CSV:** every rupee in and out, one row per event, in date order: counter bills, online UPI payments the shop confirmed (with the UPI reference), money collected at the door (with the delivery boy), refunds, late-delivery waivers and repayments to delivery boys for nearby-store purchases (with the shop's loss or gain). Amounts still owed (refunds not yet paid, delivery boys not yet repaid) and UPI payments not yet confirmed are in their own *Pending* columns, so they never mix with money that really moved. Totals and net money in are on the last line.
- **Sales register CSV:** every GST bill with taxable value, CGST, SGST, IGST, place of supply, delivery charge, round-off and payment mode, with totals.
- **GST summary CSV:** taxable value and tax per GST rate, split into within-state (CGST + SGST) and inter-state (IGST) supplies, for GST returns.

The same figures show on screen above the buttons. TEST records (demo mode, sample data) are left out unless *Include TEST records* is ticked; when included they are labelled "TEST (not real)". The files open in Excel or Google Sheets with ₹ and Hindi or Marathi names intact.

### Demo mode (TEST)
For showing or testing the shop without real money. Switch it on in Admin → Shop settings → *Demo mode (TEST)*.
- **Everyone can see it:** a striped **TEST** bar sits on top of every page of the shop and admin, and a *TEST MODE* badge stays in the corner.
- **No real payments:** customers are shown a placeholder account (UPI `demo.test@example`, *Demo Bank (TEST)*, IFSC `TEST0000000`) instead of your UPI ID. It cannot receive money: no UPI app accepts an `@example` ID. Your real UPI ID stays saved and comes back when demo mode is off.
- **Daily TEST orders** (`js/demo.js`): while demo mode is on, 3 made-up orders a day (about 9:20 am, 1:05 pm and 6:40 pm) appear in Online orders as already delivered, each with 3 to 5 products from the inventory. They are numbered `TEST-2026-0001`, never take stock, can't be turned into GST bills and don't count as sales. Switching this or demo mode off removes them. They need the back office open (it catches up on today's when opened) and never run in live mode.
- **Stamped for good:** every order and bill made while it is on is marked `demo: true` and labelled **TEST** in the order and bill lists, on the customer's tracking page, on 80 mm and A4 bills (A4 bills also get a large TEST watermark), in bills sent by email or SMS, and in the invoice CSV (*Test Record* column). A TEST order keeps showing the placeholder account even after demo mode is switched off, so nobody pays real money for it. In live mode the database stamps it, so run the latest `supabase-setup.sql` again.
- **Before real trading or an audit:** switch demo mode off, then use *Clear demo bills & orders*. It removes every TEST record (and the sample data a new shop starts with) and leaves your real ones. While TEST records exist, the dashboard notes that its figures include them.

### Sounds
The shop and the admin are silent: there are no interface sounds anywhere (no sound on pointing, clicking, logging in, placing an order or saving a bill), and no speaker button.

### Login screens look
The customer login / sign-up pop-up and the admin login page are frosted glass over softly drifting coloured lights, with a bright spot that follows the mouse and a shine across buttons and tabs. The code is in `js/glass.js`, the styles in `css/styles.css`. Visitors who ask their device for reduced motion get the glass without the movement.

### Names are checked
Customer names (checkout, sign-up, profile, POS bills, address edits) and delivery boy names must be real names: letters in any script (Hindi and Marathi work too), spaces, `.`, `'` and `-`, 2–60 characters, with no digits or symbols. In live mode the database refuses orders whose name has digits or symbols, even when the request doesn't come from the shop's own pages. Mobile numbers must be valid 10-digit Indian numbers, and a delivery boy's number can't be the customer's own.

### Delivery boy buys at a nearby store
To deliver a city order on time, the delivery boy can buy some of its items at a shop near the customer with his own money. The shop then repays him.
- **Record it:** on the order card in Online orders, open *Delivery boy buys items at a nearby store*. Tick the items he bought, enter what he paid for each, and give his name and mobile. Then click **Record purchase**.
- **Stock:** those items never left your shelf, so their stock goes back when the purchase is recorded.
- **The customer** still pays your price, and sees nothing different.
- **Repaying him:** the card shows *Repay ₹X to <name>*, plus how much the shop lost or gained compared with your price. The Online orders page also shows the total still owed to delivery boys. When you give him the money, click **Mark repaid**. Until then, **Undo** removes the purchase and takes the items from your stock again.

### Cancelling an order
On the tracking page, customers can **Cancel this order** until it leaves the shop. It's free if they haven't paid; if they paid online, the order card shows **Refund ₹X**. Once it is shipped, out for delivery, delivered or billed, they are asked to call the shop. The stock goes back. Both the customer and the back office see who cancelled it and when.

### Daily market prices
Loose items (vegetables, fruits, atta, rice, besan, suji, jowar, dals, sugar and jaggery) follow the Government of India's daily mandi prices from **Agmarknet** on data.gov.in. The code is in `js/mandi.js`.
- **When it runs:** when the back office (`admin.html`) is open, it checks once each morning and then every 3 hours. Prices change only while the back office is open on some device, so open it once a day.
- **Which rate:** today's wholesale "modal" rate from the Pune mandis, or the Maharashtra-wide rate when Pune has no rate or only one market reporting.
- **Per bunch or piece:** the mandis quote spinach, coriander, methi and mint per bunch, and radish per piece. Those items follow that rate; everything else follows the per-quintal rate.
- **Your margin is kept:** the first time an item is linked, its current selling price sets its margin over the mandi rate. After that the price moves with the market. If you type a new price yourself, that becomes the new margin.
- **Safety limits:** a price moves at most ±25% in a day, never goes above MRP, is rounded to whole rupees, and only uses rates from the last 3 days. If the feed is down, nothing changes.
- **Not covered:** branded and packed goods (oils, dairy, snacks, basmati) keep the prices you set.
- **Where to see it:** Inventory → **Daily market prices** shows the last update, with **Check now** and **Changes**. Changes is a log of every price that moved, plus switches to keep an item at a fixed price.
- **Settings:** switch it off, or add your own free data.gov.in API key, in Shop settings → *Daily market prices*. Without a key, the shop uses data.gov.in's public demo key. Your key stays on that device only.

### Online UPI payment
**Off until Supabase is connected:** while `js/config.js` is empty, customers are not offered online payment, even with a UPI ID saved, because their orders would not reach the shop. Past UPI payments, refunds and a running balance are listed in Admin → Invoice History → *UPI transactions & ledger*.

Turn it on by entering your shop's **UPI ID** (e.g. `apnadukan@okaxis`) in Admin → Shop settings → *Online UPI payment*. Leave it empty to take payment only at the door. The settings page then shows a test QR code: scan it with your phone to check it opens a ₹1 payment to your shop (you don't have to pay it).
- **How customers pay:** at checkout they pick **Pay now by UPI**. After ordering they see **Pay with a UPI app**, which opens GPay, PhonePe or Paytm on a phone with the amount and order number filled in, and a QR code to scan from a computer.
- **After paying:** they type the 12-digit **UPI reference (UTR)** from their UPI app and press **I have paid**.
- **Checking the money:** the money goes straight to your account with no gateway and no fee. The site can't see your bank account, so it can't check the payment for you. The order card shows the reference: find it in your UPI app, then click **Payment received**, or **Not received** to ask the customer to pay again or pay at the door.
- **If they don't pay online:** the order card says to collect the amount at the door.
- **Refunds:** a paid order that is cancelled, or that turns free because it was late, shows **Refund ₹X**. Send it back from your UPI app, then click **Mark refunded**.

### Help & complaints
Customers can report a problem with an order: a damaged or expired item, an order that hasn’t arrived, a wrong or missing item, poor quality, late delivery or a billing problem.
- **Not received or late:** marking the order delivered resolves these complaints and replies to the customer. A complaint stays open for staff if the customer wants a refund, or complained after the order was already marked delivered. For older ones, Admin → Complaints has a **Resolve … delivered since the complaint** button.
- **Where customers find it:** the "Something wrong with your order?" section on the home page, the **Help** button in the header, **Help & complaints** in the footer and in My account, and **Problem with this order?** on every order's tracking page.
- **What they fill in:** the order, what went wrong, which items, whether they want a refund or a replacement, a description and an optional photo. Each complaint gets a number such as `CMP-2026-0001`.
- **Customers must be logged in**, and can only complain about their own orders. The customer's name and mobile number come from the order, not from the form.
- **Admin → Complaints** lists them, with a red badge for open ones and a panel on the Dashboard. Staff can see the photo, call the customer, write a reply, and mark the complaint *In progress*, *Resolved* or *Reopen* it.
- **The customer sees the shop's reply and the status** under Help & complaints.
- **Replacement by a delivery boy:** available for *damaged*, *expired*, *wrong item*, *poor quality* and *billing problem* complaints. In the complaint, click **Send a delivery boy**, choose how many of each item to replace (never more than the customer bought), and enter his name, mobile and a time. The fresh stock is set aside right away and returned if you cancel the pickup. Then click **He has left for pickup**, tick each item as he swaps it, and click **Picked up & replaced**: the complaint is resolved and the customer gets an automatic reply. The collected items don't go back into stock. For a billing problem he brings a corrected bill and collects the old one. The customer sees his name, a **Call** button and the time in their complaint.
- Complaints are included in **Download backup**.

### Sending bills by email and SMS
- **Automatic (live mode):** each bill goes to the customer by itself, by email and by SMS. This happens when they place an order online, when you save a counter (POS) bill, and when you turn an order into a GST bill. The email holds the full bill. The SMS is a short summary with the bill number, items and total. Customers give their email at checkout (it is optional, and filled in from their account); at the counter, type it in the new **Email** field.
- **By hand (any mode):** every bill window (after a POS bill, in Online orders and in Invoice history) has **Email bill** and **SMS bill** buttons. They open your email or SMS app with the bill already written in; check it and press Send. The last send is noted on the bill.
- **Switch it off** in Admin → Settings → *Send bills to customers*. **Check setup** there shows what is ready.
- **How it works:** a small Netlify Function (`netlify/functions/send-bill.mjs`) sends the bill. It reads the bill and the customer's email and mobile from the database, never from the request. A shopper can only trigger their own order's bill; counter bills need an admin login. Each bill is sent once per channel.
- **Setting it up** (after the shop is connected to Supabase):
  1. Run the latest `supabase-setup.sql` again in Supabase → SQL Editor. It adds `bill_send`.
  2. **Email (free, 300 a day):** create a [Brevo](https://www.brevo.com) account. Under *Senders*, add and verify the address bills come from. Under *SMTP & API → API keys*, create a key.
  3. **SMS:** create a [Fast2SMS](https://www.fast2sms.com) account, add credit and copy the key from *Dev API*. The default *Quick SMS* route works without registration. For your own sender name (like `APNDKN`), register on DLT, set `FAST2SMS_ROUTE=dlt`, and add your sender ID and an approved template with two values: the bill number and the total.
  4. In Netlify → *Site configuration → Environment variables*, add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `BREVO_API_KEY`, `BILL_FROM_EMAIL`, `FAST2SMS_API_KEY` (and the DLT ones if used). Then *Deploys → Trigger deploy*. **Never put these keys in the website's files.**
  5. Admin → Settings → **Check setup** should show Email: ready and SMS: ready.

### Sweets & Mithai
A separate **Sweets** section (in the menu and as a category tile) with 30 sweets:
- **Dry sweets:** Kaju Katli, Motichoor, Besan, Boondi and Dry Fruit Ladoo, Mysore Pak, Anjeer Barfi, Kaju Pista Roll, Coconut Barfi, Mango Barfi, Agra Petha, Karanji (Gujiya), Balushahi, Soan Papdi and Peanut Chikki.
- **Milk sweets:** Kandi Pedha, Mawa Modak, Mawa Barfi, Milk Cake, Kalakand, Gulab Jamun, Rasgulla, Rasmalai, Cham Cham, Sandesh, Gajar Halwa and Shrikhand.
- **Fresh:** Jalebi, Imarti and Puran Poli.

All 27 new sweets have real photos: Mawa Modak and Mawa Barfi are the shop's own, the rest are freely licensed (credited in `img/CREDITS.md`).

Sweets are priced per kg and sold in 250 g, 500 g and 1 kg boxes (3% off the 1 kg box); Puran Poli is per piece or a pack of 4. Prices are typical Pune sweet-shop rates for December 2026 (for example Kaju Katli ₹1,200/kg, Motichoor Ladoo ₹520/kg, Gulab Jamun ₹440/kg), with GST at 5%. **Check them against your own rates** and change any price in Admin → Inventory. Each sweet shows what it's made of, how long it keeps and how to store it (milk sweets: refrigerate, 2–3 days). Shrikhand, Peanut Chikki and Soan Papdi moved here from Dairy and Snacks.

### Order again
In **My orders**, every delivered or cancelled order has an **Order again** button, and its tracking page has *Order these items again*. Either one adds that order's items to the cart, on top of anything already there, in the same pack sizes and at today's prices. It never adds more than is in stock. Items that are out of stock, no longer sold, sold in a different pack now, or not delivered to the customer's area are left out, and the message names each one with the reason. Orders still on their way don't show the button.

### Product details for customers
Customers tap a product's photo or name, on its card or in the cart, to open its details:
- **Price:** the price, MRP and saving for the chosen pack, GST, and the price per kg or litre for loose items.
- **Every pack size:** a table with each pack's price, MRP and saving.
- **Stock and delivery:** availability and the delivery time, with an ADD button.
- **Dates:** manufactured or packed on, best before or expiry with the days left, and shelf life.
- **Product information:** brand, about, ingredients, how to store, country of origin, manufacturer or packer, FSSAI licence number, and a vegetarian or non-vegetarian mark.

**Hover preview (computers):** pointing the mouse at a product card for a moment pops up an animated card beside it with every pack and its price, stock, delivery time, dates, origin and storage. It flips to the left near the right edge, closes when the mouse leaves, and clicking still opens the full details. Phones and tablets have no hover, so a tap opens the full details as before. With "reduce motion" switched on in the computer's settings, it appears without the animation.

Enter these in Admin → Products → edit a product → *Details shown to customers*. Every field is optional, and only what you fill in is shown; nothing is made up. Products without dates tell the customer to check the pack, and fresh vegetables and fruits say they have no printed dates.

**Expiry dates stop sales.** The dates are for the stock you are selling now, so update them when new stock arrives. From the day after the expiry date, the product shows as **Expired**: customers can't add it to the cart or order it, and in live mode the database refuses it too (re-run `supabase-setup.sql` after this update). Admin → Inventory shows *Expired* or *Expires in N days* (within a week) next to the stock. The POS billing desk doesn't block expired items, so check the pack at the counter.

### Install as an app
On the live site (https), customers can put ApnaDukan on their home screen like an app. It opens on its own without the browser, starts fast, and still opens with no connection, showing the products from the last visit. Orders still need a connection.
- **Android and computers (Chrome, Edge, Samsung Internet):** an *Install* banner appears at the top of the shop, and there is *Install the app* in the footer and in My account. Tapping it opens the browser's own install prompt.
- **iPhone and iPad:** Safari has no install prompt, so the same buttons show the three steps (Share → Add to Home Screen → Add).
- **Not now** on the banner hides it for 14 days. Once the app is installed, every install button disappears inside the app.
- **Files:** `manifest.webmanifest` (name, colours, icons), `sw.js` (keeps the offline copy, at the top of the site), `js/pwa.js` (the buttons) and `img/icons/` (the icon; `icon.svg` and `icon-maskable.svg` are the sources of the PNGs).
- **Updates:** pages, scripts and styles are always fetched fresh when online, so a deploy shows up straight away. The offline copy is only a fallback. Nothing from Supabase is ever stored by `sw.js`.
- **Opening `index.html` as a file** (Start ApnaDukan.bat) works as before; install needs the real https site.

### Accounts and passwords
- Customer and admin passwords are never saved as typed. Only a salted PBKDF2-SHA-256 hash is kept.
- Customers log in with their mobile number or email. If a customer forgets their password, they call the shop (the login window says so).
- Accounts live in this browser's storage, like the rest of the offline data. "Reset everything" keeps logins and accounts.
- In live Supabase mode, admins still sign in with Supabase accounts. Customer accounts are still kept per device, so for an online shop move them to Supabase Auth.

### Security
- **Automatic log-out:** the back office logs out after 5 minutes without use, at any time of day. A bill being made in POS is kept for the next login. New and late order alerts don't show while logged out, so log in again to see them.
- **Admin login:** after 5 wrong passwords in a row, the login on that device waits 1 minute, then 2, 4, 8… (up to 30) after each further miss. In live mode Supabase also limits sign-in attempts.
- **Security headers** (`netlify.toml`): a Content-Security-Policy allows scripts only from the site itself, and the pages can't be framed by other sites. The headers also switch off camera and microphone access, allow location only on this site itself (for the delivery boy's page) and always use HTTPS.
- **No outside scripts:** the Supabase and Leaflet (map) libraries are pinned copies in `js/vendor/` (versions and SHA-256 noted in `js/cloud.js` and `js/map.js`), not loaded from a CDN.
- **Only the website is published, minified:** Netlify runs `build.sh`, which copies `index.html`, `admin.html`, `404.html`, `css/`, `js/` and `img/` into `site/` and minifies the JavaScript and CSS with a pinned esbuild. The SQL script, guides and `.bat` files are never online, and the published code is compact and hard to read. The source in this repository stays readable.
- **Abuse limits (live mode):** the database accepts at most 20 orders an hour from one internet connection, 5 an hour for one mobile number and 10 complaints an hour from one connection. Admins are never limited.

The app works fully offline. Only the Google font loads from the internet, and the app falls back to Segoe UI without it.

## Delivery all over India
- Customers enter any Indian pincode (header location button, or at checkout). The app works out the state from the pincode and picks a zone:
  | Zone | Default time | Charge | Free above |
  |---|---|---|---|
  | Same city (first 3 pincode digits match the shop; for Pune also 412101, 412105, 412207, 412307 and 412308) | 20 mins | ₹30 | ₹499 |
  | Rest of the shop's state | 1–2 days | ₹49 | ₹999 |
  | Rest of India | 3–6 days | ₹99 | ₹1,999 |
- Orders to another state are billed with **IGST** instead of CGST + SGST. The receipt, invoice and CSV show the place of supply.
- Fruits, dairy and all packed groceries ship all over India. Only fresh vegetables stay within the shop's city by default, so they arrive fresh. Customers outside the city see "Pune only" on vegetables and can remove them from the cart in one tap.
- Change all of this under Admin → Shop Settings → Delivery across India. Untick the fresh-items box to ship everything everywhere.

## Product pictures
- **258 products have real photos** in `img/`, named by product code (for example `DAL001.jpg`). 29 are the shop's own photos; the rest are freely licensed from Wikimedia Commons (CC0, public domain, CC BY, CC BY-SA), not stock photos. The authors and licences are listed in `img/CREDITS.md`, and the storefront footer links to it. Keep that file with the app.
- **Every other product shows a generated drawing** (`js/art.js`): a bowl of dal, a ghee jar, paneer cubes, a milk bottle and so on. A product you add yourself shows its category icon.
- **To use your own photo:** go to Admin → Inventory and click the product's picture (or Edit → Upload photo). Photos are resized to 480 px and go live on the storefront straight away. Edit → "Remove photo" switches back to the drawing.

## What's inside
| File | Purpose |
|---|---|
| `js/data.js` | 233 seeded products (Dec 2026 ₹ rates), categories, default shop settings, demo bills/orders |
| `js/db.js` | **The only file that touches storage.** All reads and writes go through `AD.db.*`. Swap its bodies for Supabase/Firebase calls to add a backend. |
| `js/utils.js` | Pricing, GST maths (`computeBill`), amount-in-words, toasts, modals, CSV |
| `js/store.js` | Storefront: search + autocomplete, filters, product cards, cart drawer, checkout |
| `js/admin.js` | Login, dashboard, POS billing, inventory & live prices, online orders, invoice history, settings |
| `js/invoice.js` | Thermal 80 mm and A4 GST invoice layouts + `window.print()` |
| `js/splash.js` | Opening screen: logo and shop name, then the shop (styles in `css/splash.css`) |
| `js/season.js` | Home banner scenery: time of day, festival themes (with their dates) and rain |
| `js/app.js` | Hash router, event delegation, live refresh across tabs |
| `js/vendor/` | Pinned copies of the Supabase library (used only in live mode) and Leaflet (the tracking map) |
| `404.html` | "Page not found", also shown for files that are never published |

## How the numbers work
- Price, MRP and stock are stored **per unit** (kg, L, dozen, pack…). Pack sizes multiply them, and can take an extra % off for bulk packs (atta 5 kg = ₹195).
- Selling prices **include GST** (Indian MRP convention). Each line's taxable value = net ÷ (1 + GST%), split equally into CGST and SGST. A bill discount is spread across lines in proportion to their value before tax is worked out.
- Stock is deducted when a POS bill is saved or an online order is placed. Cancelling an order returns the stock. Converting an order to a GST bill does not deduct it again.
- Invoice numbers run per year: `INV-2026-0001`, and online orders use `ORD-2026-0001`.

## Before going live
- Check each product's GST slab with your CA. The seeded slabs reflect the rates after the September 2025 GST rationalisation: fruit-juice, milk and plant-milk drinks 5%, soft drinks and other sweetened or caffeinated drinks 40%, packaged water and plain soda 5%. 12% is still selectable.
- Delivery charges are added to the bill without GST.
- Replace the sample GSTIN, address and phone in **Shop settings**. Then use **Clear demo bills & orders**.
- Without Supabase, both logins are checked in the browser. They stop casual visitors, but anyone with the files can still read the data. For a public website, use live mode (Supabase), where the database enforces the admin login.
- Data lives in this browser's localStorage, so use **Download backup** regularly.
- Tip: keep the storefront and admin open in two tabs. Price and stock changes and new orders show up live in both.

## Going live (free)

See **DEPLOY.md**: Supabase (free online database, live sync, admin login) + Netlify (free hosting). Fill in `js/config.js`, run `supabase-setup.sql` once, then drag the folder onto Netlify Drop. With `js/config.js` empty the app keeps working offline as before.


## Copyright

Copyright (c) 2026 pulkitmishra170. All rights reserved. See `LICENSE`: the code, designs and styles may not be copied, reused or redistributed without written permission. Every code file and page starts with this notice, and the minified files keep it. Product photos keep their own free licences (`img/CREDITS.md`).

Minifying makes copying harder, but anything a browser runs can still be saved by a visitor; the notice is what gives you legal grounds to have a copy taken down. Keep the GitHub repository private if you don't want the readable source to be public.
