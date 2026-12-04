# Proximi Pre-Launch Website (Cloudflare Pages + D1)

## Step 1: Push to GitHub
Upload all files in this folder to a new GitHub repository (e.g. `proximi-web`).

## Step 2: Create Cloudflare D1 Database
1. Open Cloudflare Dashboard -> **Storage & Databases** -> **D1 SQL Database** -> **Create**.
2. Name it `proximi-db`.
3. Open the **Console** tab inside `proximi-db` and paste the contents of `schema.sql`, then click **Execute**.

## Step 3: Deploy on Cloudflare Pages
1. Open **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Select your `proximi-web` repository.
3. Set **Build output directory** to `public` (leave Build command empty).
4. Under **Settings -> Functions -> D1 database bindings**, add Variable name `DB` -> select `proximi-db`.
5. Under **Settings -> Environment variables**, add `ADMIN_PASSCODE` with your chosen secret passcode.
6. Under **Custom domains**, add `proximi.in` and `www.proximi.in`.
