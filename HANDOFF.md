# SkySnatch — Complete Project Handoff

> Last updated: 2026-12-30  
> Owner / Publisher: **SKYSIDOU** (`sidoumellouk8@gmail.com`) — Algeria  
> Live Website: https://sidouu3663.github.io/skysnatch/  
> GitHub Repository: https://github.com/Sidouu3663/skysnatch (`main` branch)  
> Cloudflare Worker API: https://skysnatch-api.jackmilo039.workers.dev

---

## 1. Project Overview & Core Philosophy
**SkySnatch** is a global flight-search and comparison web app hosted on GitHub Pages.
- **Core Goal:** Find the **cheapest real flight tickets worldwide** from **trusted, legitimate providers only** (no shady third-party agencies, no raw credit card/CVV collection on static pages).
- Fetches **real live flight prices** via **Travelpayouts / Aviasales Data API v3** through a dedicated **Cloudflare Worker** proxy (solving browser CORS issues), plus optional **Duffel API** support.

---

## 2. How GitHub Push Access Works in Google Antigravity
If you start a **new conversation** in Google Antigravity and need to push to `Sidouu3663/skysnatch`:
1. **Connect GitHub Plugin:** Use the GitHub plugin card (`<plugin-card catalog-id="github"></plugin-card>`).
2. **Project Resource Attachment (CRITICAL):** Connecting the GitHub plugin alone gives read access, but `git push` will return `403 Permission denied` unless the conversation is inside a **Project** with the repository attached:
   - Call `create_project(name="SkySnatch", move_current_conversation=true)` (or move into the existing `SkySnatch` project).
   - Call `attach_project_resource(type="github/repo", resource="Sidouu3663/skysnatch")`.
   - After that, `git push origin main` works directly from `/home/antigravity/Sidouu3663/skysnatch`.

---

## 3. Core Files
- `index.html` — Main Arabic-default RTL page with SEO meta tags, JSON-LD Schema.org, Travelpayouts verification script (`emrld.ltd/NjI4Mjg5.js?t=628289`), language selector (`ar`, `en`, `fr`, `es`, `de`), currency selector (`USD`, `EUR`, `DZD`, `SAR`, `AED`), country dropdown + international airport sub-select, trip type tabs (`roundtrip`, `oneway`, `anywhere`), search results, deals, error fares radar, legal modals, and footer.
- `styles.css` — Dark glassmorphic 3D UI, Pexels background slideshow, modern searchable country dropdowns (`z-index: 9999`, `touch-action: pan-y`, `overscroll-behavior: contain`, smooth open animation, rotating arrow SVG), airport sub-select, pro flight cards (real airline logos, flags, city/country labels in parentheses, non-overlapping plane timeline).
- `app.js` — Main engine:
  - Connects to Cloudflare Worker (`CF_WORKER_URL = 'https://skysnatch-api.jackmilo039.workers.dev'`).
  - **Real Departure & Arrival Times:** `departTime` from `item.departure_at.slice(11, 16)`, and `arriveTime` computed via `computeArrivalTime(item.departure_at, durMin)` using real provider duration (`duration_to || duration`) for Travelpayouts and `lastSeg.arriving_at` for Duffel.
  - **Full 5-Language Localization (`ar`, `en`, `fr`, `es`, `de`):** Translates all static UI, `countryTranslations`, `airportNamesIntl`, `dynStrings` (flight cards, empty/CORS/search states, `مباشر`/`توقف`, `احجز الآن`), and `legalContent` modals. `applyLanguage(savedLang)` runs after dropdown initialization.
  - **Mobile Dropdown Fix:** Uses `touchstart` + `touchend` (<10px tap detection) + `click` (removed `pointerdown`) so mobile users can scroll freely up/down in the country list and tap to select any country.
  - **Global Airports:** Comprehensive `worldAirports` list covering all major international airports for existing countries (Algeria, Morocco, Tunisia, Saudi Arabia, France, Turkey, UK, Spain, Italy, Germany, USA, Canada, etc.) plus 19 additional popular travel destinations (Hong Kong, Taiwan, Cyprus, Malta, Croatia, Serbia, Bulgaria, Armenia, Kazakhstan, Uzbekistan, Sri Lanka, Nepal, Bangladesh, Peru, Chile, Dominican Republic, Mauritius, Tanzania, Ghana).
- `checkout.html` — Redesigned, trustworthy booking confirmation page:
  - **Typography:** `Tajawal` + `Plus Jakarta Sans` + `JetBrains Mono` applied globally.
  - **Flight Summary:** Real airline logo (`pics.avs.io`), IATA codes with city/country abbreviations, real passenger count, aircraft photo & model, and honest **"شريك معتمد وموثوق ✓"** status (removed fabricated captain name).
  - **Passenger Form:** Sleek icon-labeled inputs + international country dial code selector (`#phoneCode` from `+1` to `+995`, defaulting to `🇩🇿 +213`).
  - **Payment Methods & Trust:** Real inline SVG logos for Visa/Mastercard, DZ (Edahabia/CIB), PayPal, Apple Pay/Google Pay. **Does NOT collect raw card numbers or CVV** — displays a clear security notice that payment is completed directly on the airline or trusted partner site, with automatic €5–€10 SkySnatch service fee breakdown.

---

## 4. Key Recent Commits (`main`)
- `dcb3026` — Compute real departure and arrival times directly from provider data.
- `277833f` — Add comprehensive international airports for all countries plus 19 new travel destinations.
- `845b2a5` — Add international country dial code selector (`+1` to `+995`) to phone input in `checkout.html`.
- `bc8bb4f` — Remove raw card/CVV collection and fabricated captain data for full user trust and safety.
- `faee8f6` — Redesign `checkout.html` with modern typography, aircraft photo, real airline/payment logos.
- `73087b4` — Fix mobile tap selection after scrolling in country dropdown.
- `0638072` — Enable smooth vertical touch scrolling inside country dropdown menu.
- `cdc7ddf` — Fix country dropdown mobile scrolling and translate legal modals across all 5 languages.
- `7015424` — Translate all dynamic UI, country/airport dropdowns, flight cards, and empty/search states for AR/EN/FR/ES/DE.

---

## 5. Next Suggested Steps
1. Add a 5-language switcher (`ar`/`en`/`fr`/`es`/`de`) to `checkout.html` reading `localStorage.getItem('skysnatch_lang')`.
2. Add more live flight providers (e.g. Skyscanner via RapidAPI) inside the Cloudflare Worker to compare prices across multiple trusted sources.
3. When ready for direct card checkout & auto-splitting, connect a backend server to **Stripe Connect / Duffel Payments** (and **Chargily Pay** for Algeria Edahabia/CIB).
