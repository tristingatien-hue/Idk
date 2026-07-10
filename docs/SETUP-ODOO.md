# Connecting Odoo — one-time setup

Total time: about 5 minutes. Works with **Odoo Online** (yourcompany.odoo.com)
and **self-hosted Odoo** (version 14 or newer — that's when API keys arrived).

## What the connection does

- **Orders** — confirmed sales orders (`sale.order`) sync into the Orders
  pipeline, with the customer, line items, total, and the commitment date as
  the ship-by warning.
- **Inbox** — customer messages on those orders (the "chatter") show up as
  threads; replying from the app posts your message straight back onto the
  order in Odoo.
- **Publishing** — publishing a listing creates (or updates, matched by SKU)
  a product in your Odoo catalog with the templated title, sales description,
  price, and cost. If the eCommerce module is installed it's also published
  to your website shop automatically.

## 1. Find your server URL and database name

- **Odoo Online**: the URL is what's in your browser, e.g.
  `https://mycompany.odoo.com`. The database name is usually the same
  subdomain (`mycompany`) — you can confirm it under **Settings →
  Activate the developer mode**, then the database name shows in the URL,
  or just try the subdomain first.
- **Self-hosted**: the URL is wherever you host Odoo (include the port if
  non-standard, e.g. `https://erp.example.com` or `http://192.168.1.10:8069`).
  You picked the database name when you created it; `/web/database/manager`
  lists them.

## 2. Create an API key (don't use your password)

1. In Odoo, click your avatar (top right) → **My Profile** (or
   **Preferences**) → **Account Security** tab.
2. Click **New API Key**, give it a name like `Shop Tycoon Console`, and
   confirm with your password.
3. **Copy the key immediately** — Odoo shows it only once.

If you don't see the Account Security tab, your Odoo is older than v14 or
your admin has disabled API keys.

## 3. Connect in the app

1. Open the app → **Channels** → **Odoo** → **Connect…**
2. Fill in the server URL, database name, your login email, and the API key.
3. Click **Connect**. The key is stored encrypted on your PC only; the app
   signs in over Odoo's official JSON-RPC API. Orders and order messages
   start syncing on the next cycle (or hit Sync now).

## Troubleshooting

- **"Odoo rejected the sign-in"** — one of the four values is off. The
  database name is the usual culprit; on Odoo Online try the subdomain.
  Also make sure you pasted the API key, not your password.
- **"Odoo returned a non-JSON response"** — the URL isn't pointing at an
  Odoo server (or points at a login page behind a proxy). Use the bare
  root URL with no path.
- **Status shows "expired"** — the API key was revoked or your admin rotated
  keys. Create a fresh key and reconnect.
- **Publishing works but the product isn't on the website** — the eCommerce
  (website_sale) module isn't installed, so products land in the catalog
  only. Install eCommerce and republish, or publish the product manually
  in Odoo.
- **Orders sync but quantities look off** — only real product lines are
  counted; note/section lines on the order are ignored on purpose.
