# What’s new in ApnaDukan

The version number is `AD.VERSION` in `js/data.js`. It is shown in Admin → Shop settings.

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
