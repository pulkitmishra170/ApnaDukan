# What’s new in ApnaDukan

The version number is `AD.VERSION` in `js/data.js`. It is shown in Admin → Shop settings.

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
