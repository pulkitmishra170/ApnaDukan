# Going live: Supabase + Netlify (both free)

Without these steps, ApnaDukan runs offline and keeps all data in one browser. Going live puts products, stock, orders, bills and complaints in one online database, so every phone and computer stays in sync, and the admin login is enforced by the database.

## 1. Create the database (Supabase)
1. Sign up at [supabase.com](https://supabase.com) and create a new project. Pick the Mumbai region if it is offered.
2. Open **SQL Editor → New query** and paste the whole of `supabase-setup.sql`.
3. **Before you click Run:** on the last line, change `owner@example.com` to your own admin email. Change it there in the editor, not in the file, because the file is uploaded with the website. Then click **Run**.
4. Open **Authentication → Users → Add user** and create a user with the **same email** and a strong password. This is your back-office login.
5. Open **Authentication → Sign In / Providers** and turn off **Allow new users to sign up**. Shoppers don't need Supabase accounts, and leaving sign-up open lets strangers create logins.
6. To add staff, create a user for each one (step 4), then add their email in **Table Editor → ad_admins**.

Running `supabase-setup.sql` again is safe, and you should do it after every update to that file. It never deletes your products, orders or bills.

## 2. Connect the website to it
In Supabase, open **Project Settings → API** (or **Connect**). Copy the **Project URL** and the **anon / publishable** key into `js/config.js`:

```js
window.AD_CONFIG = {
  supabaseUrl: 'https://abcdefghijkl.supabase.co',
  supabaseKey: 'eyJ…'   // anon / publishable key only
};
```

The anon key is meant to be public: the database rules in `supabase-setup.sql` decide what it can do. **Never** put the `service_role` / secret key in any website file.

The first time you log in to `admin.html`, an empty database is filled with the starting catalogue and the default shop settings. Go to **Shop settings** and enter your real shop name, address, pincode, phone and GSTIN.

## 3. Put it online (Netlify)
- **Automatic (recommended):** in Netlify, choose **Add new site → Import an existing project**, then pick this GitHub repository. `netlify.toml` is already set up and every push to `main` deploys. Its build step (`build.sh`) copies only the website's files (`index.html`, `admin.html`, `404.html`, `css/`, `js/`, `img/`) into `site/`, minifies the JavaScript and CSS, and publishes that, so `supabase-setup.sql`, the guides and the `.bat` files are never online.
- **Quick:** drag the whole `ApnaDukan` folder onto [app.netlify.com/drop](https://app.netlify.com/drop). This skips the build step, so every file is uploaded unminified; `netlify.toml` still blocks the SQL script and the guides.

`netlify.toml` also sends security headers with every page (see **Security** in `README.md`). Its Content-Security-Policy lets pages talk only to the site itself, `*.supabase.co` and the government mandi feed. If you ever put Supabase on your own domain, add that domain to `connect-src`, both as `https://` and `wss://`, or the live database will be blocked.

The shop is at `https://<your-site>.netlify.app/` and the back office at `https://<your-site>.netlify.app/admin.html`.

## 4. Optional: email and SMS bills
See **Sending bills by email and SMS** in `README.md`. In short, add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `BREVO_API_KEY`, `BILL_FROM_EMAIL` and `FAST2SMS_API_KEY` under Netlify → **Site configuration → Environment variables**, and redeploy. Then click **Admin → Shop settings → Check setup**.

## What the database protects
- Shoppers can read only the catalogue and the shop settings. Orders, bills and complaints are visible only to admins, plus each shopper's own orders and complaints, which they read with a private key saved on their phone.
- **Orders are priced by the database.** `place_order` works out every price, pack size, GST amount, the delivery charge and the total from the catalogue and your settings. It refuses the order if the shopper's page showed a different total, and asks them to check their cart. Stock is taken off in the same step, so two shoppers can never buy the last packet twice.
- Only admins can change products, stock, prices, orders, bills or settings.
- **Online UPI payments.** A shopper can only send the UPI reference for their own order, using its private key, through `upi_submit`. The same reference can't be used for two orders. Only staff can mark a payment as received, after checking the shop's UPI app. Online UPI is accepted only while a UPI ID is set in Shop settings.
- **Abuse limits.** `place_order` accepts at most 20 orders an hour from one internet connection and 5 an hour for one mobile number, and `raise_complaint` at most 10 complaints an hour from one connection, so a script can't flood the shop with fake orders or tie up its stock. The counts are kept for a day in `ad_rate`, as scrambled (md5) values, not raw IPs or numbers. Admins are never limited.
- **Run `supabase-setup.sql` again after updating the site.** It is safe to re-run, and it adds new functions such as `cancel_my_order`, `upi_submit` and the abuse limits.

## Good to know
- Customer accounts (name, mobile, password) are still kept on each shopper's device, and so is the private key that lets a phone read its own orders. A customer who switches phones can't see orders placed on the old one. The shop can still see every order in the back office.
- Keep taking **Download backup** from Shop settings now and then. Supabase's free plan does not include automatic backups.
