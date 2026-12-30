# SkySnatch — Complete Project Handoff

> Last updated: 2026-12-30  
> Owner / Publisher: **SKYSIDOU** (`sidoumellouk8@gmail.com`) — Algeria  
> Live Website: https://sidouu3663.github.io/skysnatch/  
> GitHub Repository: https://github.com/Sidouu3663/skysnatch (`main` branch)

---

## 1. Project Overview
**SkySnatch** is a global flight-search and comparison web app hosted on GitHub Pages.
It fetches **real live flight prices** via **Travelpayouts / Aviasales Data API v3** through a dedicated **Cloudflare Worker** proxy (solving browser CORS issues).

## 2. Core Files
- `index.html` — Main Arabic-default RTL page with SEO meta tags, JSON-LD Schema.org, Travelpayouts verification script (`emrld.ltd/NjI4Mjg5.js?t=628289`), language selector (`ar`, `en`, `fr`, `es`, `de`), currency selector (`USD`, `EUR`, `DZD`, `SAR`, `AED`), country dropdown + international airport sub-select, trip type tabs (`roundtrip`, `oneway`, `anywhere`), search results, deals, error fares radar, legal modals, and footer.
- `styles.css` — Dark glassmorphic 3D UI, Pexels background slideshow, modern searchable country dropdowns (`z-index: 9999`, smooth open animation, rotating arrow SVG), airport sub-select, pro flight cards (real airline logos, flags, city/country labels in parentheses, non-overlapping plane timeline).
- `app.js` — Main engine:
  - Connects to Cloudflare Worker (`CF_WORKER_URL = 'https://skysnatch-api.jackmilo039.workers.dev'`).
  - Optional Duffel API integration (reads `localStorage.getItem('duffel_token')` — NOT hardcoded because GitHub blocks plaintext Duffel tokens in public repos).
  - Global `worldAirports` list covering Arab world, Europe, Asia, Americas, Oceania, and Africa + `extraAirports` (including Algerian domestic airports like `GJL`, `BSK`, `BJA`, `QSF`, etc. and global city IATA codes like `PAR`, `LON`, `MOW`, `NYC`, `ROM`, `MIL`, `TYO`, etc.).
  - Real airline logos via `https://pics.avs.io/120/120/{IATA}.png` + `airlineNames` Arabic/English dictionary.
  - Trip type tabs: `roundtrip`, `oneway` (hides return date), `anywhere` (searches cheapest 15 destinations worldwide from chosen origin).
  - Country dropdown uses `pointerdown` + `click` event delegation for instant mobile/desktop selection and auto-closes when clicking outside.
  - Full 5-language switcher (`ar`, `en`, `fr`, `es`, `de`) persisted in `localStorage` (`skysnatch_lang`).
  - Flight card "احجز الآن" button routes to `checkout.html` with full flight query parameters.
  - Fallback direct Aviasales affiliate link (`marker=628289`) if live fetch fails.
- `checkout.html` — Dedicated Arabic RTL checkout page:
  - Automatic **€5–€10 SkySnatch service fee** calculation:
    - `< 120€` → **`+5€`** (e.g. `80€` → `85€`)
    - `120€ – 249€` → **`+7€`**
    - `250€ – 499€` → **`+8€`**
    - `500€+` → **`+10€`**
  - Passenger details form, 4 payment method UIs (Visa/Mastercard, Edahabia/CIB, PayPal, Apple Pay/Google Pay), booking reference confirmation (`SKY-XXXXXX`), and direct Travelpayouts partner issuance button.
  - *Note:* Real card charging and automatic payment splitting require a backend server connected to Stripe Connect / Duffel Payments / Chargily.

## 3. Infrastructure & APIs
- **Travelpayouts / Aviasales**
  - Affiliate Marker: `628289`
  - Verification script: already in `index.html` (`https://emrld.ltd/NjI4Mjg5.js?t=628289`)
  - API Token: stored safely in Cloudflare Worker secret **`TP_TOKEN`** *(do NOT commit raw tokens to public GitHub)*.
- **Cloudflare Worker Proxy (LIVE & WORKING)**
  - Worker URL: `https://skysnatch-api.jackmilo039.workers.dev`
  - Env Secret: `TP_TOKEN`
  - Supports query params: `origin`, `destination` (optional for Anywhere mode), `depart` (optional `YYYY-MM`), `limit`.
  - Returns live Travelpayouts JSON with full CORS headers (`Access-Control-Allow-Origin: *`).
- **Duffel API**
  - Test token is NOT stored in GitHub (blocked by GitHub push protection). Loaded via `localStorage.getItem('duffel_token')`.
- **Previously tested & ruled out**
  - Amadeus Self-Service (closed free tier).
  - Kiwi Tequila (closed open signup).
  - `corsproxy.io` (requires paid API key).
  - `api.allorigins.win` (frequent timeouts).
  - `api.codetabs.com` (HTTP 521).

## 4. Key Recent Commits (`main`)
- `aba5f2b` — Translate all remaining UI text (title, globe overlay, radar badge, footer, placeholders, toast) and preserve label icons.
- `238c1f3` — Complete full-page translations for AR/EN/FR/ES/DE and fix mobile country selection with `pointerdown` delegation.
- `5924ba8` — Add global city IATA codes (`PAR`, `LON`, `NYC`, etc.) and full 5-language translation.
- `ca66e51` — Upgrade flight cards with real airline logos, Arabic airline names, country flags, city labels, and clean timeline.
- `9b08180` — Connect Travelpayouts flight search directly to Cloudflare Worker proxy.
- `00b6088` — Show direct live Aviasales affiliate search button when CORS blocks browser fetch.
- `4288965` — Enable one-way & anywhere cheapest flight modes and expand world countries/airports list.
- `9ac9e3a` — Fix country dropdown positioning above airport selector, smooth open animation, arrow SVG rotation, and outside-click close.
- `961cc13` — Fix duplicate search/dropdown handlers, optimize API fetches, remove unused Three.js.
- `ac29e0c` — Add professional `checkout.html` page with automatic €5–€10 service fee.

## 5. Next Suggested Steps
1. Translate dynamic airport/country dropdown names and flight card badges (`مباشر`, `توقف`, `احجز الآن`) to match the selected language (`ar`/`en`/`fr`/`es`/`de`).
2. Add more global airlines/airports as needed to `airlineNames` and `worldAirports`.
3. When ready for real direct card checkout & auto-splitting, connect a backend server to **Duffel Payments / Stripe Connect** (and **Chargily Pay** for Algeria Edahabia/CIB).
4. Add additional live flight providers (e.g., Skyscanner via RapidAPI) inside the Cloudflare Worker.
