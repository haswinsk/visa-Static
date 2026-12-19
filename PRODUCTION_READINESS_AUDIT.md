# PRIME MERIDIAN OVERSEAS — Initial Production Readiness Audit

Audit date: 2026-12-19
Scope: repository and local build configuration for the Cloudflare Pages static frontend, with the Express/MongoDB application retained for later full-stack use.

This report records the initial inspection before implementation changes. Items marked pending require a build, browser, provider, or owner-side check and are not treated as verified.

## Repository inventory

- React 19, TypeScript, Vite 7 and Tailwind 4 frontend under `src/`.
- Express 5 and Mongoose 9 API under `server/`, including customer authentication, session middleware, public catalog and enquiry routes, customer portal, admin content/casework, storage and mail services.
- Vite site config uses port 5174 with `strictPort: true` and emits SEO assets from the catalog fixture.
- Static catalog fixture, 15 featured country records, self-hosted fonts, local Earth textures, local images, a home hero MP4, and an optional intro manifest.
- Existing Node API tests and Playwright browser tests cover static navigation, routes, catalogue interaction and WhatsApp enquiry behavior.
- Cloudflare Pages SPA fallback is present in `public/_redirects`. A Vercel config and Vercel-oriented deployment instructions are also present; there is no Wrangler deployment command.
- The lockfile was updated during this audit when Vite was upgraded from `7.3.7` to `7.3.8` to address the critical advisory found in the dependency audit.

## Initial findings and dispositions

### High

- **Production deployment details were not aligned.** The README described a Vercel frontend. It now documents Cloudflare Pages, branch `main`, `npm run build`, `dist`, Pages redirects/headers and the static build variables. The Cloudflare dashboard settings and a real deployment still require provider access.
- **The seeded homepage content failed the admin site-edit input schema.** The fixture WhatsApp number now includes its required country prefix, and the API contract test passes. Full-stack WhatsApp links also use the published catalog number through the shared validation/link helper.
- **Production domain and sitemap are unconfigured in tracked defaults.** `VITE_SITE_URL` is blank in `.env.example`. The Vite plugin emits `sitemap.xml` only when this value is supplied. Do not publish the proposed canonical domain until its DNS and TLS configuration are verified.
- **Destination images depended on external Unsplash URLs.** The existing photos are now mirrored as local WebP assets and catalog paths are local. Country flags are also local SVGs, so static destination browsing no longer requests Unsplash or FlagCDN assets.

### Medium

- **Cinematic introduction assets are absent.** `public/intro/manifest.json` contains no frames, so the optional intro cannot play and reports that it is unavailable. The hero video and the rest of the site are separate; intro media were already documented as assets that still need to be supplied and reviewed.
- **Cloudflare-specific security headers were absent.** A Pages `_headers` file now defines CSP, clickjacking, content-type, referrer and permissions policies plus immutable caching for hashed assets. This policy needs a live Pages response check after deployment.
- **Absolute sitemap generation depends on deployment configuration.** The robots file omits a sitemap line when no site origin is configured. Dynamic page metadata uses the current request origin, while the initial HTML contains generic metadata.
- **The page uses a 20.9 MiB hero MP4.** Its byte size is below Cloudflare Pages' documented 25 MiB individual-file limit. The MP4 has H.264 `avc1`/`avcC` markers and its `moov` atom precedes `mdat` (fast-start). Playback still needs browser verification.

### Low

- **Host-specific configuration is mixed.** `vercel.json`, Apache `.htaccess` copying in the Vite plugin, and Cloudflare `_redirects` coexist. The Cloudflare fallback is present; other artifacts may be unnecessary for Pages but are retained until deployment behavior is checked.
- **The bundle has large Three.js and GSAP chunks.** They are split into separate chunks and used by globe/intro interactions. Production bundle sizes and real-device behavior still need review before any optimization that could affect the visual experience.

## Verified by initial source inspection

- Static mode supplies the bundled catalog and skips the catalog fetch and session check. The shared API client rejects backend calls in static mode.
- The public layout gates login, tracking and portal navigation using centralized feature flags. Static enquiry handling runs before the authenticated backend submission branch and uses the centralized WhatsApp builder.
- Country card and detail image elements include error fallbacks; the image request itself remains dependent on the configured source.
- Form schemas validate name, email, international phone, destination, travel purpose, traveller count, future date, consent and message length.
- Backend files and full-stack routes remain in the repository.
- `.env` and `.env.*` are gitignored; values are intentionally not copied into this report. The example file uses placeholders/empty values for backend secrets.
- The latest static-mode production-default change is committed on local `main` and was pushed to `origin/main` as `f58aea5` before this audit.
- Initial checks: `npm run typecheck` passed. `npm test` reported 3 passed, 1 failed (seeded homepage schema mismatch above), and 1 MongoDB-backed workflow skipped because no test database was configured.

## Audit implementation updates

- Fixed the site-edit schema mismatch and aligned the backend's default frontend origin/test with `https://visa-static.pages.dev`.
- Updated WhatsApp helper callers so static mode uses the centralized business number and full-stack mode uses the published catalog number.
- Added local WebP destination photographs and local SVG flags; flag and destination image failures have local/hidden fallbacks.
- Added Cloudflare Pages headers and updated deployment documentation.
- Updated Vite from the vulnerable pinned `7.3.7` to the patched `7.3.8` after npm audit reported a critical dev-server advisory. The full dependency audit then reported zero vulnerabilities.
- Earlier browser runs passed static navigation, static routes, no API calls, WhatsApp enquiry, homepage/globe selection, geographic polygon selection, mobile nav, form validation, reduced motion and contact form metadata/layout checks. After the travel-book mobile padding adjustment, its standalone browser test timed out in the managed browser; that one responsive visual check remains unverified.
- A clean production build succeeded with all static flags explicitly set (`VITE_STATIC_MODE=true`, auth/dashboard/admin/tracking flags false, static enquiry true). The generated JS contains the static WhatsApp and consultation CTAs. It also retains the shared full-stack navigation's `Login` label in a JS chunk, while static runtime gates prevent that control from rendering; static runtime browser tests checked the header/mobile/footer and disabled routes.
- `npm run typecheck` passed. `npm test` passed 4 tests, failed 0, and skipped the MongoDB-backed workflow because no test database was configured.
- `git diff --check` passed. The current branch is `main`, and at inspection it was based on `origin/main` commit `f58aea5`; this audit's changes had not yet been committed.
- A final `npm audit --omit=dev` refresh could not reach the npm advisory endpoint in the managed environment. The earlier dependency patch install reported zero vulnerabilities after Vite was updated.
- The managed browser network blocks third-party hosts; localizing the photos and flags removed those image requests from the static site. Browser teardown remains slow and was stopped after all reported test cases completed.

## Pending verification before production readiness

- A responsive travel-book browser case timed out after the small-screen padding adjustment; rerun it in an unrestricted browser environment.
- Browser playback of the hero MP4 and live Pages response headers/assets remain unverified in this environment.
- Recheck dependency advisories when the npm registry is reachable.
- The repository has no configured production canonical domain. Set `VITE_SITE_URL` only after domain and TLS are verified.
- Cloudflare Pages project settings and the live preview at `https://visa-static.pages.dev`; this requires provider/network access and cannot be inferred from source. This audit does not claim the deployed site is fixed.
- Production canonical domain, verified contact details, and intro media confirmation.

## Severity rule

Critical means a launch-blocking correctness or security issue. High means a material launch requirement with a provider or owner decision. Medium means a recommended fix or verification. Low means optional cleanup. No item is marked fixed solely from inspection.
