# PRIME MERIDIAN OVERSEAS

React/Vite/Tailwind client and an Express/Mongoose API for a tourist visa consultancy. The public website includes a geographically anchored Three.js globe, a searchable destination directory and enquiry intake. Customers and staff have separate authenticated workspaces.

## Run locally

Node.js 20.19+ (22 LTS recommended) and a MongoDB instance are required for the full stack. The frontend can run by itself with a read-only editorial catalog. If the live catalogue is unavailable, the site labels preview content and provides a retry action. Enquiries, accounts, tracking and admin actions depend on the API and will not simulate a successful operation when it is unavailable.

1. Run `npm ci` and copy `.env.example` to `.env`.
2. Set `MONGODB_URI`, `FRONTEND_URL`, and a unique `JWT_SECRET` of at least 32 characters. Generate the secret with `openssl rand -hex 48`. When using a different Vite port or host, allow its exact origin via `FRONTEND_URL` or `CORS_ORIGINS`.
3. Run `npm run seed` to install the initial catalog without overwriting existing edits. Run `npm run dev:stack` to start Vite and Express. Alternatively, use `npm run dev` for the UI and `npm run server` for the API separately. The development and preview proxies default to `127.0.0.1:8787`; override with `PMO_DEV_API` if needed.
4. Provision staff with the private CLI below. Public registration creates customer accounts only. Sign in at `/admin/login`; there is no public admin registration or admin navigation link.

```bash
read -rsp 'New staff password: ' ADMIN_PASSWORD; printf '\n'
printf '%s' "$ADMIN_PASSWORD" | npm run admin:create -- operator@example.com 'Operations'
unset ADMIN_PASSWORD
```

## Media and content

The 13 supplied introduction images and the Earth GLB were not in the project. The homepage Earth photograph is separate from the cinematic player. Follow [`public/intro/README.md`](public/intro/README.md) to activate the exact sequence and optionally supply the aligned Earth model. No substitute landmark frames are used. Intro framing, the passport/airplane sequence and GLB alignment still need review with the actual assets.

The starter country copy is guidance, not a verified document checklist or a promise of approval. No government fees, approval odds or processing estimates are seeded. Staff can publish requirements and processing information with an official link and verification date. About Us copy and public contact details are editable in the admin content editor; contact fields remain blank and are not displayed until confirmed details are supplied. Only publish client testimonials with permission. Guest enquiries are not silently linked by email. Staff must verify the customer's identity before linking an enquiry or creating an application.

## Integrations

Set the following in the API environment, not in a Vite environment variable. Admin Overview displays whether integrations have been configured; that is not a delivery or provider health test.

| Integration | Variables and responsibilities |
| --- | --- |
| MongoDB Atlas | `MONGODB_URI`: application-scoped database user, TLS, backups and a narrow IP access list or private networking. |
| SMTP | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL`. Use verified sender identity and test email delivery. The enquiry reference is sent without customer PII. Without SMTP, the enquiry is stored and recovery email explicitly remains unavailable. |
| WhatsApp | `WHATSAPP_NUMBER` in international digits, e.g. country code and full number. The admin content editor can also publish confirmed business email, phone, WhatsApp, address, hours and social links. The prefilled link sends no passport details or form values other than the optional selected destination/category. |
| Cloudinary | `CLOUDINARY_URL` for public, approved destination images only. Review assets before attaching them to a published country. |
| Private S3 | `S3_BUCKET`, `S3_REGION`, optional `S3_ENDPOINT`/`S3_PATH_STYLE`, AWS credentials or an appropriate service identity, optional `S3_ENCRYPTION`. Enforce no public access and encryption on the bucket. Scope the API identity to get/put/delete under `applications/`. Never place identity documents in Cloudinary public media or client assets. |

Customer uploads only work for an explicit application document request. They are limited to PDF, JPG and PNG with MIME/signature and size checks. Object keys are random, private, and removed from API application views. Download links are bearer capabilities valid for 60 seconds. Configure private-object lifecycle/backups, provider access logs, malware scanning appropriate for the jurisdiction, and alerts before accepting identity documents. If versioning is enabled, set retention for non-current versions as well.

## Deploy

### Static launch on Cloudflare Pages

1. Connect this repository to Cloudflare Pages from the repository root. Use production branch `main`, build command `npm run build`, and output directory `dist`. This is a Pages project; do not use `wrangler deploy` as a Worker deployment command.
2. Production builds default to static mode if `VITE_STATIC_MODE` is unset. Set these explicitly in the Cloudflare Pages production build environment to keep the launch configuration visible:

   ```env
   VITE_STATIC_MODE=true
   VITE_ENABLE_CUSTOMER_AUTH=false
   VITE_ENABLE_GOOGLE_AUTH=false
   VITE_ENABLE_EMAIL_OTP=false
   VITE_ENABLE_CUSTOMER_DASHBOARD=false
   VITE_ENABLE_ADMIN_LOGIN=false
   VITE_ENABLE_APPLICATION_TRACKING=false
   VITE_ENABLE_STATIC_ENQUIRY=true
   ```

   No MongoDB URI, JWT, SMTP credential, or backend secret belongs in a Vite variable. Static mode uses the bundled catalog and sends guest enquiries to WhatsApp; the customer must press Send in WhatsApp.
3. Set `VITE_SITE_URL` only to the canonical HTTPS domain after DNS and TLS have been verified. The Pages preview URL is not assumed to be the canonical domain. The build omits an absolute sitemap when no verified site URL is supplied.
4. `public/_redirects` provides the React SPA fallback and `public/_headers` adds Pages response headers. After deployment, inspect the Pages build log, `dist`, headers, nested route refresh, images and media on the live hostname. Confirm `/sitemap.xml` only after the canonical URL is configured.

### Full-stack reactivation

1. Create MongoDB Atlas and configure credentials and network access for Render. Set the URI on the Render service, then run `npm run seed` and the staff-provisioning CLI against the intended production database from a trusted environment. Rerun the seed after catalog changes to add destinations, synchronize featured flags and archive removed destinations; existing country details and editorial edits are preserved. Confirm `/api/health` returns `200`.
2. Deploy the API from `render.yaml` (or use `npm ci --omit=dev` and `npm run server`). Set `FRONTEND_URL` to the exact HTTPS Cloudflare Pages origin or verified custom frontend domain; add other required exact HTTPS origins to `CORS_ORIGINS`. Configure provider secrets in Render. Review `TRUST_PROXY_HOPS` for the actual proxy chain; keep it unset or `0` without a trusted ingress proxy.
3. To enable the React authentication and API flows on Pages, set `VITE_STATIC_MODE=false`, enable the required customer/admin/tracking flags, and set `VITE_API_URL=https://prime-meridian-overseas.onrender.com/api` (or the verified API origin). Set `VITE_SITE_URL` to the verified canonical HTTPS origin. Rebuild after changing Pages variables or published countries.
4. Cross-site Pages and Render hostnames may encounter third-party cookie restrictions. Prefer verified same-site custom domains for cookie authentication. Use `COOKIE_SAME_SITE=lax` for same-site domains or `none` only for direct cross-site requests over HTTPS. Confirm sign-in, logout, password reset delivery, tracking authorization, enquiry notifications, private upload, expiring download, admin publication and the deployed intro. Set alerting, backups, and production rate-limit storage before scaling to multiple API instances; the default limiter is per instance.

## Data retention and security

The API uses bcrypt, role-specific JWT cookies, database-checked access and revocation, server validation, explicit cross-origin checks, rate limits, private response headers and short-lived download links. Staff can delete closed enquiries or completed applications, and customers can delete their own account after all applications close. Review the public privacy copy, consent, records holds, staff procedures and configured retention periods against the applicable laws before launching.

Run `npm run retention` for a dry run. Use `npm run retention -- --apply` on an approved schedule to delete expired private documents and closed records. Review `DOCUMENT_RETENTION_DAYS` and `CLOSED_RETENTION_DAYS`, and coordinate the policy with your storage and backup providers. The application does not purge active files on a timer. Limit workspace access to verified staff, monitor login activity, and rotate credentials if compromise is suspected.

## Checks

```bash
npm run typecheck
npm run build
npm test
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm test
npx playwright install --with-deps chromium
npm run test:browser
```

Mongo-backed tests use a randomly named disposable test database; do not point them at a production cluster. The browser suite also has an opt-in database-backed flow. Point the Vite proxy at a disposable, seeded API and provide `PMO_LIVE_TESTS=1`, `PMO_E2E_ADMIN_EMAIL`, and `PMO_E2E_ADMIN_PASSWORD`. Use `PMO_TEST_BASE_URL` if preview is not on `http://localhost:4175`; the API must allow the test origin.

## Asset credits

- Homepage hero: custom-generated artwork for this project; never used as an introduction reference frame.
- Destination photographs: [Canada](https://www.pexels.com/photo/rock-mountain-under-blue-sky-1450572/), [United Kingdom](https://www.pexels.com/photo/big-ben-at-dusk-15156245/), [Australia](https://www.pexels.com/photo/sydney-opera-house-with-ferry-in-sydney-harbour-36983171/), [United Arab Emirates](https://www.pexels.com/photo/sunset-over-burj-khalifa-dubai-skyline-38866155/), [France](https://www.pexels.com/photo/eiffel-tower-with-sculptures-in-paris-36841144/), [United States](https://www.pexels.com/photo/high-rise-buildings-466685/) from Pexels.
- Additional destination photographs: existing Unsplash images are mirrored as local WebP files for static hosting; the visual sources are unchanged.
- Country flags: SVG files are served locally from `public/geo/flags/` rather than requested from FlagCDN at runtime.
- Globe boundaries: Natural Earth via World Atlas, converted to GeoJSON for spatial interaction at runtime. Textures: Earth assets from the Three.js examples; flags from FlagCDN. Cormorant Garamond and Manrope are self-hosted Google Fonts distributed under the SIL Open Font License.
