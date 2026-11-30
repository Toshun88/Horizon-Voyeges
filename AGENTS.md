# Horizon Voyages — Project Rules

## Automatic Netlify Production Sync
Whenever you modify website code, pages, API routes, styles, or configuration in this project:
1. Verify locally (`npx tsc --noEmit` and `npm test`; if `prisma/schema.prisma` changed, repack `lib/dbBundle.ts` via `node scripts/pack-db.js`).
2. Commit the changes cleanly on `master` (never commit `.netlify`, `.env`, `.env.local`, or `*.db-wal`/`*.db-shm`).
3. **Always deploy to Netlify immediately after making website updates** so the live hosted site stays in sync:
   - **Site Name:** `horizon-voyages-4ir8`
   - **Site ID:** `97b2b2e4-b464-4063-8a86-5c16ec4adbc9`
   - **Live URL:** `https://horizon-voyages-4ir8.netlify.app`
   - If a Git remote with Netlify Continuous Deployment is configured (`git remote -v`), push to the linked branch so Netlify auto-builds; otherwise call the `netlify_netlify` MCP `netlify-deploy-services-updater` (`operation: "deploy-site"`, `siteId: "97b2b2e4-b464-4063-8a86-5c16ec4adbc9"`) and run the returned deploy command in the project root.
   - Do not skip deploying unless the user explicitly asks for local-only changes.
