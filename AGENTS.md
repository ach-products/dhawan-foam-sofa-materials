<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Catalogue architecture
- Keep pure pricing/filtering helpers in the shared browser-safe `src/lib/catalogue.ts` module; grid and detail pages must use the same product specifications and helpers.
- Product data is production data, stored in the Supabase Postgres database (`products` table) managed via `src/lib/products.functions.ts` and the `/admin` panel. The static `products` array in `catalogue.ts` is seed/reference data only (used by `scripts/setup-db.mjs`), not the live source for the public catalogue's own admin-managed state.
- Categories (name, description, specification/size labels, image) are production data too, stored in the `categories` table and managed via `src/lib/categories.functions.ts` and the `/admin` panel's Categories view. They're fetched into the shared shell's React context (`src/components/catalogue-shell.tsx`) alongside products — pages must read categories from there, not from a static list. Renaming a category cascades to every product that references it.
- Selling points and representative pictures live in `src/lib/product-content.ts`, derived from each product's own fields; only state rate-list facts or general material knowledge there. Branded per-product pictures are `public/product-images/p/<slug>-<n>.webp`, counted in `src/lib/product-images.json`. A photo uploaded in `/admin` always wins over them.
- Uploaded photos are stored inline in the database, but listings must never return them: they return `/photo/...` URLs (`src/lib/photo-url.ts`, served by `src/routes/photo.$kind.$id.$index.ts`), and saves turn those URLs back into the stored photo. New uploads go through `src/lib/compress-image.ts`.
- Keep enquiry selections in the shared shell's React context. Submitting an enquiry calls `src/lib/enquiries.functions.ts`, which inserts a real row into the `enquiries` table — this is a real submission, not a demo action. "Download bill" remains a separate, secondary action that only exports a local copy.

- Show photos through `displayPhoto` (phone-sized copies on Vercel). Connect through `POSTGRES_URL` with `max_pipeline: 1`, as `src/lib/db.server.ts` explains; never the session pooler. A failed load must show `CatalogueError`, never an empty catalogue.
- Public UI: text is at least 12px and touch targets about 44px on phones. Animate only transform and opacity, and keep the reduced-motion rule in `styles.css` working.

- Listings show one card per range: `src/lib/product-family.ts` groups products that differ only by size, reading their names. A search shows individual products instead, so exact sizes stay findable. Range pictures are `public/product-images/family/<key>.webp`, listed in `src/lib/family-images.json`.

## Deploying
- `npx vercel deploy --prod` uploads this folder. `.vercelignore` keeps customer backups, `android/` with its signing key, and the APK out of it; check with `vercel deploy --dry` after adding private files.

## Addresses
- `src/routes/$.tsx` catches unknown addresses: `src/lib/old-links.ts` redirects the ones people guess, and the rest show `MissingPage`. Add an entry there when a page moves.

## Login and guide
- Both login pages share `src/components/login-stage.tsx`: a sofa built layer by layer, styled under `.sb-` and `.login-`. The form must stay usable while it plays.
- `getDemoPhone()` returns the full `+91` number. Never add the country code again.
- The guide video in `public/guide/` shows sample data only. Re-record it when the admin screens change.

## Colour theme
- Navy `#004082` (`--primary`) carries actions and text; teal `#44C1BD` (`--teal`) marks what is new or selected, always with navy text on it. Use the tokens in `src/styles.css`, not new colours.

## Admin panel architecture
- `/admin` is one route whose screens (home, enquiries, products, editor, more) are search parameters, so the phone's back button works. Screens live in `src/components/admin/`, data and undo messages in `use-admin.ts`, styles under `.ad-` in `styles.css`.
- List edits of price and visibility go through `updateProducts`, which never touches photos. Price text keeps its unit through `src/lib/price-edit.ts`.
- `submitEnquiry` is public: it takes names and prices from the database, limits floods, and saves before it sends alerts, so a failed alert never loses an enquiry. Statuses are in `src/lib/enquiry.ts`.
- Photos go through `src/lib/compress-image.ts`, which also converts HEIC from phones; cropping is `crop-dialog.tsx`. Write quantities with `quantityLabel`, never as a bare number.
- `src/lib/quote-image.ts` draws the estimate picture shared on WhatsApp. `src/lib/import-sheet.ts` makes and reads the Excel sheet; `importProducts` skips names that already exist. Load `exceljs` and `heic-to` only on demand, they are large.
- Alerts use Web Push (`src/lib/push.server.ts`, `public/admin-sw.js`, table `push_subscriptions`). The service worker must not cache pages. Changing the `VAPID_*` keys silently disconnects every phone.
- The Android app in `android/` is a Trusted Web Activity that opens the live `/admin`, so site changes need no new APK. `public/.well-known/assetlinks.json` must match the signing key in `android/signing/` (gitignored; losing it means users must reinstall). Its one native screen, `SendActivity`, receives the estimate picture and a number through an `intent://send` link and opens that WhatsApp chat; raise `versionCode` and ship a new APK when it changes.
- The admin panel at `/admin` manages real, persistent product data via `src/lib/products.functions.ts` (backed by the `products` table in the production Supabase database) — edits, publishing, and deletes are permanent, not in-memory or demo state.
- `/admin` requires a real login (`/admin-login`, `src/lib/admin-auth.functions.ts`/`admin-auth.server.ts`), checked against `ADMIN_USERNAME`/`ADMIN_PASSWORD`. A successful login issues a stateless, HMAC-signed session token (5-day expiry, reusing `OTP_SIGNING_SECRET`) stored client-side via `src/lib/admin-session.ts`. Every mutating admin server function (`saveProduct`, `deleteProducts`, `saveCategory`, `deleteCategory`, `listAllProducts`, `updateProducts`, `listEnquiries`, `updateEnquiry` and the alert functions) re-verifies that token server-side (`requireAdmin`) — the client-side route guard in `__root.tsx` is only a UX convenience, not the real protection.
- The public catalogue's own login (`/login`, OTP-based) now keeps a customer signed in for 30 days; the admin session above is separate and lasts 5 days.
- Server-only secrets (`BLACKSMS_API_KEY`, `BLACKSMS_SENDER_ID`, `OTP_SIGNING_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `POSTGRES_*`, `SUPABASE_SERVICE_ROLE_KEY`) live in `.env.local` (gitignored) for local dev and in each deployment platform's own env var store (Vercel, and Lovable Secrets for the Lovable Cloud build) — never in a committed file.
