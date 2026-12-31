# SkySnatch — Complete Project Handoff

> Last updated: 2026-12-31  
> Owner / Publisher: **SKYSIDOU** (`sidoumellouk8@gmail.com`) — Algeria  
> Live Website (GitHub Pages): https://sidouu3663.github.io/skysnatch/  
> Cloudflare Workers Hosting (Static Assets): https://skysnatch.jackmilo039.workers.dev *(toggle ON in Domains tab)*  
> Cloudflare Worker API: https://skysnatch-api.jackmilo039.workers.dev  
> GitHub Repository: https://github.com/Sidouu3663/skysnatch (`main` branch)

---

## 1. Project Overview & Core Philosophy
**SkySnatch** is a global flight-search and booking platform.
- **Core Goal:** Find the **cheapest real flight tickets worldwide** from **trusted, legitimate providers only**.
- **Business Model:** Customer searches live flights → pays online via **Stripe Checkout** (Visa / Mastercard / Apple Pay / Google Pay) with an automatic **€5–€10 SkySnatch service fee** (`<120€ → 5€`, `<250€ → 7€`, `<500€ → 8€`, `500€+ → 10€`) → Stripe Webhook calls **Duffel API** to auto-issue the real e-ticket (`PNR`) → **Resend** emails confirmation to customer (BCC `sidoumellouk8@gmail.com`).
- **Free Global Stack:** Cloudflare Workers Static Assets + GitHub Pages + Cloudflare Worker API (`skysnatch-api`) + Travelpayouts/Aviasales (free affiliate API) + Resend (free 3,000 emails/mo) + Stripe & Duffel (pay per transaction).

---

## 2. How GitHub Push Access Works in Google Antigravity (CRITICAL)
In any **new Google Antigravity conversation**, to push to `Sidouu3663/skysnatch`:
1. Emit `<plugin-card catalog-id="github"></plugin-card>` and ask the user to connect it.
2. Put the conversation inside the **SkySnatch** Project (`create_project` or `move_conversation_to_project`) with `attach_project_resource(type="github/repo", resource="Sidouu3663/skysnatch")`.
3. Run `gh auth status` to configure git credentials, clone `https://github.com/Sidouu3663/skysnatch.git`, and then `git push origin main` works cleanly.

---

## 3. Production Cloudflare Worker API (`skysnatch-api`)
- **Live URL:** `https://skysnatch-api.jackmilo039.workers.dev`
- **Source file:** `worker.js` *(must be copied & deployed in Cloudflare Dashboard after the `2b0e6c1` update!)*
- **Active Endpoints:**
  - `POST /api/create-checkout` — Creates real **Stripe Checkout Session** (2 line items: base flight fare + €5–€10 SkySnatch service fee) and stores passenger & `duffel_offer_id` metadata.
  - `POST /api/stripe-webhook` — Verifies Stripe HMAC-SHA256 signature (`STRIPE_WEBHOOK_SECRET`), listens to `checkout.session.completed`, auto-issues real ticket via **Duffel API** (`POST https://api.duffel.com/air/orders`) when `DUFFEL_ACCESS_TOKEN` & `duffel_offer_id` exist, and emails confirmation via **Resend** (`BCC: sidoumellouk8@gmail.com`).
  - `GET /api/duffel-search?origin=ALG&destination=CDG&departure_date=YYYY-MM-DD&passengers=1` — **NEW (`2b0e6c1`):** Live Duffel Offer Requests search returning bookable offers with real `offerId`.
  - `GET /?origin=ALG&destination=CDG` — Live **Travelpayouts / Aviasales v3** proxy (verified HTTP 200 OK).

### Encrypted Secrets in Cloudflare Dashboard (`Settings → Variables and Secrets`)
| Secret Name | Status | Purpose |
| :--- | :--- | :--- |
| `TP_TOKEN` | ✅ **Encrypted & Verified (HTTP 200)** | Travelpayouts / Aviasales live flight prices |
| `STRIPE_SECRET_KEY` | ✅ **Encrypted** | Live Stripe Checkout session creation |
| `STRIPE_WEBHOOK_SECRET` | ✅ **Encrypted** | Stripe Webhook HMAC-SHA256 verification |
| `RESEND_API_KEY` | ✅ **Encrypted** | Automatic confirmation emails via Resend |
| `DUFFEL_ACCESS_TOKEN` | ⏳ **Pending Duffel Live ID review** | Auto-issuing real airline tickets (`duffel_live_...`). Once approved, add token + fund Duffel Balance. |

> **SECURITY RULE:** Never commit or paste secret API keys into GitHub files or chat. All secrets stay encrypted in Cloudflare Secrets only.

---

## 4. Repository Files (All Live on `main`)
- `index.html` — Main Arabic-default RTL page, SEO meta, JSON-LD, 5-language selector (`ar`/`en`/`fr`/`es`/`de`), currency selector, live flight search & results.
- `styles.css` — Dark glassmorphic 3D UI, responsive mobile layout.
- `app.js` — Live search engine (`CF_WORKER_URL`), full 5-language airline name lookup (`airlineNames` + `airlineNamesEn` incl. `AH → Air Algérie`, `5O → ASL Airlines France`), `TLM`/`PAR` cities, passes `arriveTime`, `lang`, and `offerId` to `checkout.html`.
- `checkout.html` — Verified live via browser test (`ALG → PAR`, Spanish `es`):
  - **Language dropdown removed** from topbar (auto-inherits `?lang=` from URL or `localStorage`).
  - **Full 5-language translation** (`ar`/`en`/`fr`/`es`/`de`) including `cityLabelsByLang` (no Arabic leaking into ES/FR/EN/DE).
  - **Both departure & arrival times** shown (`#sumTime` & `#sumArriveTime` with `computeArrivalTime` fallback).
  - `translate="no"` on airline/IATA/time fields so Chrome auto-translate never corrupts `PAR` or `5O`.
  - Passes `offerId` to `POST /api/create-checkout`.
- `worker.js` — Production Cloudflare Worker (Stripe Checkout + Stripe Webhook + Duffel search & auto-ticketing + Resend email + Travelpayouts proxy).
- `robots.txt` & `sitemap.xml` — SEO files ready for Google Search Console (excludes `/checkout.html`).
- `privacy.html`, `terms.html`, `about.html`, `contact.html` — Complete legal & trust pages matching SkySnatch dark theme (`canonical`, meta description, `index, follow`).
- `wrangler.jsonc` — Configures Cloudflare Workers Static Assets (`"assets": { "directory": "." }`).
- `.assetsignore` — Excludes `.git`, `.wrangler`, `worker.js`, `wrangler.jsonc`, `HANDOFF.md`, `README.md` from public static hosting.

---

## 5. Key Commits on `main` (Latest First)
- `HEAD` — Add `favicon.svg` across all 6 HTML pages, add `preconnect`/`dns-prefetch` speed hints (`skysnatch-api`, `pics.avs.io`, `unpkg.com`), and translate hidden Edahabia/CIB badge `title` attributes.
- `11c3c3f` — Update `HANDOFF.md` with full conversation context.
- `cfa0dae` — Add `.assetsignore` to exclude `.git`, `worker.js`, and internal docs from public assets.
- `da58549` — Add `wrangler.jsonc` for Cloudflare Static Assets deploy (`Build #e6ded7e8` ✅ succeeded in 52s).
- `9f0b400` — Add SEO files (`robots.txt`, `sitemap.xml`) and legal/trust pages (`privacy.html`, `terms.html`, `about.html`, `contact.html`).
- `2b0e6c1` — Add live `/api/duffel-search` endpoint in `worker.js` and pass `offerId` through `app.js` & `checkout.html`.
- `30381ce` — Remove checkout lang dropdown, add arrival time, localize cities in all 5 langs, protect IATA codes with `translate="no"`.
- `6bb3d8b` — Fix airline names (`AH`/`5O`), add `TLM`/`PAR` & missing cities, complete 5-lang `checkout.html` i18n.

---

## 6. Exact Next Steps for New Conversation
1. **Activate Cloudflare Worker URL:** In Cloudflare → `Workers & Pages → skysnatch → Domains`, toggle ON **`skysnatch.jackmilo039.workers.dev`** (already deployed & green ✅).
2. **Update SEO URLs** in `robots.txt`, `sitemap.xml`, and `canonical` tags across `privacy.html`, `terms.html`, `about.html`, `contact.html` once the final live domain is confirmed (either `skysnatch.jackmilo039.workers.dev` or a purchased `skysnatch.com` via Cloudflare Registrar ~\$10/yr).
3. **Re-deploy updated `worker.js` in Cloudflare Dashboard** (`skysnatch-api`) so `/api/duffel-search` is live.
4. **Once Duffel approves Live ID verification:** Add `DUFFEL_ACCESS_TOKEN` (`duffel_live_...`) to Cloudflare Secrets and fund Duffel Balance for automatic e-ticket (`PNR`) issuance.
5. **Submit to Google Search Console:** Add property → submit `sitemap.xml` → Request Indexing for homepage.
