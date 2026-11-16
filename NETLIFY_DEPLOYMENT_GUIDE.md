# Netlify Deployment Guide — Horizon Voyages

This guide explains how to host and deploy **Horizon Voyages** (Next.js 15 App Router, TypeScript, Tailwind CSS, Prisma) on Netlify.

---

## 1. Quick Overview of Netlify Configuration

The project already contains:
- `netlify.toml`: Preconfigured build commands, Next Runtime v5 plugin (`@netlify/plugin-nextjs`), security headers, and asset cache headers.
- `@netlify/plugin-nextjs`: Installed in `devDependencies` to support Next.js App Router (Server Actions, dynamic routes, API routes, middleware, and Image Optimization).

---

## 2. Option A: Git Continuous Deployment (Recommended)

This is the standard and most reliable way to host on Netlify:

### Step 1: Initialize Git and Push to GitHub / GitLab
```bash
git init
git add .
git commit -m "feat: complete Horizon Voyages responsive platform ready for Netlify"
git remote add origin https://github.com/YOUR_USERNAME/horizon-voyages.git
git branch -M main
git push -u origin main
```

### Step 2: Import into Netlify
1. Log in to [app.netlify.com](https://app.netlify.com).
2. Click **"Add new site"** &rarr; **"Import an existing project"**.
3. Select your GitHub repository (`horizon-voyages`).
4. Netlify will automatically detect:
   - **Base directory**: `.` (or empty)
   - **Build command**: `npx prisma generate && npm run build` (from `netlify.toml`)
   - **Publish directory**: `.next`

---

## 3. Option B: Direct CLI Deployment

If you prefer deploying directly from your terminal:

```bash
# 1. Install Netlify CLI globally
npm install -g netlify-cli

# 2. Login to your Netlify account (opens browser)
netlify login

# 3. Link or create a new Netlify site
netlify init

# 4. Deploy to production
netlify deploy --prod --build
```

---

## 4. Required Environment Variables in Netlify Dashboard

In Netlify, go to **Site configuration** &rarr; **Environment variables** &rarr; **Add a variable** and configure the following:

| Variable Name | Example / Production Value | Description |
| :--- | :--- | :--- |
| `NODE_VERSION` | `20` | Node.js runtime version |
| `DATABASE_URL` | `postgresql://user:pass@ep-xyz.neon.tech/horizon` | Connection string for persistent database (Neon, Supabase, Railway, etc.) |
| `ADMIN_KEY` | `your-secure-admin-secret` | Internal admin authentication key |
| `APP_BASE_URL` | `https://your-site-name.netlify.app` | Base URL of your deployed Netlify site |
| `NEXT_PUBLIC_APP_URL` | `https://your-site-name.netlify.app` | Public canonical app URL |
| `PAYMENT_PROVIDER` | `sslcommerz` | Payment engine |
| `SSLCOMMERZ_STORE_ID` | `your_store_id` | SSLCommerz Store ID (live or sandbox) |
| `SSLCOMMERZ_STORE_PASSWORD` | `your_store_password` | SSLCommerz Store Secret |
| `SSLCOMMERZ_IS_LIVE` | `false` (for sandbox) or `true` (live) | SSLCommerz environment flag |
| `PAYMENT_CHANNELS_ENABLED` | `bkash,nagad,rocket,upay,visa,mastercard,amex,nexus,internet_banking,emi,sslcommerz` | Enabled payment methods |

> [!TIP]
> **Database Persistence on Serverless**:
> Because Netlify functions run in an ephemeral serverless environment, local SQLite files (`dev.db`) do not persist writes across deployments or container recycles. For a production deployment with live bookings and accounts, connect a hosted serverless database such as **Neon** (Postgres), **Supabase**, or **Prisma Postgres**.

---

## 5. Verification Checklist Post-Deployment

- [ ] Homepage loads at `https://your-site-name.netlify.app`
- [ ] Flight, Hotel, Bus, and Train search results respond with live/demo data
- [ ] Responsive navigation and mobile drawer work seamlessly across all screen sizes
- [ ] SSLCommerz Sandbox payment redirect works via `/api/payments/initiate`
- [ ] E-Ticket download and printable receipts render properly
