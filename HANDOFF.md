# SkySnatch — Complete Project Handoff

> Last updated: 2026-12-31  
> Owner / Publisher: **SKYSIDOU** (`sidoumellouk8@gmail.com`) — Algeria  
> Live Website: https://sidouu3663.github.io/skysnatch/  
> GitHub Repository: https://github.com/Sidouu3663/skysnatch (`main` branch)  
> Cloudflare Worker API: https://skysnatch-api.jackmilo039.workers.dev

---

## 1. Project Overview & Core Philosophy
**SkySnatch** is a global flight-search and booking platform hosted on GitHub Pages.
- **Core Goal:** Find the **cheapest real flight tickets worldwide** from **trusted, legitimate providers only** (no shady third-party agencies).
- **Business Model:** Customer searches real live flights → pays online via **Stripe Checkout** (Visa / Mastercard / Apple Pay / Google Pay) with an automatic **€5–€10 SkySnatch service fee** → Stripe Webhook calls **Duffel API** to auto-issue the real e-ticket (`PNR`) → **Resend** emails the ticket confirmation to the customer (BCC `sidoumellouk8@gmail.com`).
- **Free Global Stack:** GitHub Pages (free) + Cloudflare Workers (free tier) + Travelpayouts/Aviasales (free affiliate API) + Resend (free 3,000 emails/mo) + Stripe & Duffel (no monthly fee, pay per transaction).

---

## 2. How GitHub Push Access Works in Google Antigravity (CRITICAL)
In any **new Google Antigravity conversation**, to push to `Sidouu3663/skysnatch`:
1. **Connect GitHub Plugin:** Emit `<plugin-card catalog-id="github"></plugin-card>` and ask the user to connect it.
2. **Project Resource Attachment:** Connecting the GitHub plugin alone gives read access, but `git push` returns `403 Permission denied` unless the conversation is inside a **Project** with the repository attached:
   - Call `create_project(name="SkySnatch", move_current_conversation=true)`
   - Call `attach_project_resource(type="github/repo", resource="Sidouu3663/skysnatch")`
   - Clone `https://github.com/Sidouu3663/skysnatch.git` into `/home/antigravity/Sidouu3663/skysnatch`
   - Then `git push origin main` works cleanly!

---

## 3. Production Cloudflare Worker (`skysnatch-api`)
- **Live URL:** `https://skysnatch-api.jackmilo039.workers.dev`
- **Source file:** `worker.js` (deployed on Cloudflare Workers — **100% live and verified**).
- **Active Endpoints:**
  - `POST /api/create-checkout` — Creates a real **Stripe Checkout Session** with 2 line items: (1) base flight fare, (2) automatic **€5–€10 SkySnatch service fee** (`<120€ → 5€`, `<250€ → 7€`, `<500€ → 8€`, `500€+ → 10€`).
  - `POST /api/stripe-webhook` — Verifies Stripe HMAC-SHA256 signature (`STRIPE_WEBHOOK_SECRET`), listens to `checkout.session.completed`, auto-issues real ticket via **Duffel API** (`POST https://api.duffel.com/air/orders`), and sends confirmation email via **Resend** (`https://api.resend.com/emails`, BCC `sidoumellouk8@gmail.com`).
  - `GET /?origin=ALG&destination=CDG` — Live **Travelpayouts / Aviasales v3** proxy (verified **HTTP 200 OK**, returning real flights e.g. `ALG → CDG $57`).

### Encrypted Secrets Configured in Cloudflare Dashboard (`Settings → Runtime variables and secrets`)
| Secret Name | Status | Purpose |
| :--- | :--- | :--- |
| `TP_TOKEN` | ✅ **Encrypted & Verified (HTTP 200)** | Travelpayouts / Aviasales live flight prices |
| `STRIPE_SECRET_KEY` | ✅ **Encrypted** | Live Stripe Checkout session creation |
| `STRIPE_WEBHOOK_SECRET` | ✅ **Encrypted** | Live Stripe Webhook (`skysnatch-webhook` → `checkout.session.completed`) signature verification |
| `RESEND_API_KEY` | ✅ **Encrypted** | Free automatic email confirmations via Resend |
| `DUFFEL_ACCESS_TOKEN` | ⏳ **Pending Duffel Live ID review** | Auto-issuing real airline tickets (`duffel_live_...`). User already submitted ID verification via Stripe Connect inside Duffel; once approved, add the `duffel_live_...` token as `DUFFEL_ACCESS_TOKEN`. |

> **SECURITY RULE:** Never commit or paste secret API keys into GitHub files or chat. All secrets stay encrypted inside Cloudflare Worker Secrets only. Hardcoded `TP_TOKEN` was already removed from `app.js` (`076986d`).

---

## 4. Core Repository Files
- `worker.js` — Production Cloudflare Worker (Stripe Checkout + Stripe Webhook + Duffel auto-ticketing + Resend email + Travelpayouts proxy).
- `index.html` — Main Arabic-default RTL page with SEO meta tags, JSON-LD, Travelpayouts verification script, 5-language selector (`ar`, `en`, `fr`, `es`, `de`), currency selector, searchable country/airport dropdowns, flight results, deals, error fares radar, legal modals.
- `styles.css` — Dark glassmorphic 3D UI, responsive mobile layout, flight cards, dropdown styling.
- `app.js` — Live search engine calling `CF_WORKER_URL`, real departure/arrival times, full 5-language localization including dynamic flight card badges (`badgeKey: 'cheapest' | 'live'` fixed in `bdec8e3`), real airline logos (`pics.avs.io`).
- `checkout.html` — Redesigned booking & payment page:
  - Connected directly to `POST https://skysnatch-api.jackmilo039.workers.dev/api/create-checkout` (real Stripe Checkout redirect + `?status=success` return handler).
  - 5-language switcher (`#checkoutLang`) synced with `localStorage.getItem('skysnatch_lang')`.
  - Fixed `captainName` null crash that previously blocked JS execution.
  - Upgraded **RTL-safe, snug-fitting SVG payment logos** (Visa, Mastercard, Edahabia, CIB, PayPal, Apple Pay, Google Pay).
  - Redesigned **airline summary box** (clean 2-row layout, no vertical text wrapping) and **modern visual flight path timeline** (glowing dashed track, departure/arrival dots, plane icon, duration & stops badges).
  - International phone dial code selector (`+1` to `+995`, default `🇩🇿 +213`).
  - No raw card/CVV collection on static HTML (all payments go securely through Stripe Checkout).

---

## 5. Key Commits (`main`)
- `bdec8e3` — Translate flight card badge (`cheapest`/`live`) dynamically across all 5 languages (`ar`/`en`/`fr`/`es`/`de`).
- `08a9c8d` — Redesign airline summary box and add modern flight path timeline to `checkout.html`.
- `88955ea` — Fix RTL overlap in payment logos and fit pills snugly around each logo.
- `b965f6b` — Upgrade payment method logos to crisp official SVG badges (Visa, Mastercard, Edahabia, CIB, PayPal, Apple Pay, Google Pay).
- `17fafb6` — Add Stripe webhook handler with HMAC-SHA256 signature verification, Duffel auto-ticketing, and Resend email.
- `d4f8902` — Connect `checkout.html` to live Stripe Checkout via Cloudflare Worker.
- `882582f` — Add production Cloudflare Worker (`worker.js`) for Stripe Checkout with auto €5–€10 service fee.
- `076986d` — Remove exposed `TP_TOKEN` from `app.js`, fix `captainName` crash, add 5-language switcher to `checkout.html`.

---

## 6. Known Minor Bugs / Immediate Next Tasks for New Conversation
1. **Airline code shown twice in `checkout.html` (`AH (AH)` instead of `Air Algérie (AH)`):**
   - Add a comprehensive IATA airline name lookup map in `checkout.html` (and `app.js` for codes like `5O → ASL Airlines France`, `AH → Air Algérie`, etc.) so real airline names always display instead of `AH (AH)` or `5O`.
2. **Complete French/EN/ES/DE translation of remaining static Arabic labels in `checkout.html`:**
   - Currently `txtBack`, `txtSecure`, `payBtnText`, and `sumStops` translate dynamically; expand `applyCheckoutLang` to also translate the summary title (`ملخص الرحلة والفاتورة`), `عدد المسافرين`, `وجهة دولية`, `نوع الطائرة`, `حالة المزود`, price breakdown labels, passenger form labels, and payment section labels.
3. **Add `TLM` (Tlemcen) and missing airport city labels** (e.g. `PAR → Paris 🇫🇷` in `app.js` and `checkout.html`).
4. **Once Duffel approves ID verification:** Add `DUFFEL_ACCESS_TOKEN` (`duffel_live_...`) to Cloudflare Worker Secrets to complete live automatic ticketing.
5. **Optional future step:** Integrate **Chargily Pay** (Algeria Edahabia/CIB) inside `worker.js`.
