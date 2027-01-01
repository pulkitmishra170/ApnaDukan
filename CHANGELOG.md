# What’s new in ApnaDukan

The version number is `AD.VERSION` in `js/data.js`. It is shown in Admin → Shop settings.

## 1.2.7 (January 2027)

- When a cart reaches free delivery, a banner says so and the cart's delivery bar glows (once per cart).
- "You save ₹…" counts up in the cart, and is now next to the checkout button so it is always in view.
- Tapping a product makes its photo grow into the details page.
- A big green tick draws itself when an order is placed, and the empty cart shows a swinging basket.
- Products that became cheaper in the last 24 hours carry a "Price drop" tag.
- On touch screens, swipe an item left in the cart to remove it, with Undo.
- The home banner follows the time of day, and has themes for Makar Sankranti, Holi, Ganpati, Diwali and the monsoon. They switch on by date; choose one yourself in Admin → Shop settings → Home banner theme. Holi, Ganpati and Diwali dates are listed up to 2029 in `js/season.js`.
- The back office has them too: an opening screen, the same scenery on the login page and a greeting on the dashboard, numbers that count up, a tick when a bill is saved, a price drop note in the inventory, photo zoom into the edit form, and Undo when an item is removed from a bill (button, or swipe left on touch screens).

## 1.2.6 (January 2027)

- The shop opens with a short animated screen (logo, shop name and tagline), then shows the main page. Tap to skip it.

## 1.2.5 (December 2026)

- Anjeer Barfi has a photo. A photo uploaded in Admin → Inventory stays.

## 1.2.4 (December 2026)

- Customers can't pay online by UPI until the shop is connected to its database, as their orders would not reach the shop. They pay at the door. Demo mode still shows the placeholder TEST account.
- Invoice History shows a **UPI transactions & ledger** table: payments, refunds and a running balance for the chosen dates.

## 1.2.3 (December 2026)

- The back office logs out after 5 minutes without use, at any time of day (before: 60 seconds at night, never during delivery hours).

## 1.2.2 (December 2026)

- Cancel one product in an order (the red ✕ next to it in Online orders), until the order is delivered or has a GST bill. The total, GST, packing list, stock and refund follow; the rest of the order carries on.
- The bill lists that product stamped **CANCELLED**, and **REFUNDED** with the amount once its money is sent back. The customer sees it in their order with the reason.
- Several refunds on one order now add up instead of replacing each other. Run `supabase-setup.sql` again to get this online too.

## 1.2.1 (December 2026)

- Stamps on bills, 80 mm and A4: green **PAID** once the money is in, blue **REFUNDED** with a tick once the refund is marked done, and red **CANCELLED** on each product of a cancelled order. Unpaid bills have no stamp.
- Shop settings → Show bill stamps: five TEST sample orders, one for each case (demo mode only).
- Admin can open the receipt of a cancelled order.
- The thank-you line on 80 mm bills prints in black.

## 1.2 (December 2026)

**Delivery**
- 20-minute delivery promise across Pune, worked out from the customer’s own area. Far villages stay at 1–2 days.
- Each order is picked up from the nearest warehouse (the 51 listed are planned; replace them with the real list).
- Live GPS of the delivery boy on the customer’s tracking map, through a private link that ends with the delivery.

**iPads and phones**
- Every page fits all iPad sizes, upright, sideways and in split view.
- Admin on tablets: all sections visible at once, full inventory table, products and bill side by side from 1000 px.
- Sales, Inventory and Settings no longer slide sideways on phones.

**Fixes**
- Online UPI orders are no longer refused by the online database. Run `supabase-setup.sql` again to get this.

**Demo**
- Three TEST orders a day while demo mode is on. They never touch stock, bills or sales.
