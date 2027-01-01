# Kora Roastery & Bakehouse

Editorial single-page café experience and local-demo operations suite for **Kora Roastery & Bakehouse** (Sindhu Bhavan Road, Ahmedabad), built with React, TypeScript, Vite, and deployed as static assets on Cloudflare Workers (`kora-roastery`).

## What's Inside

- **Visual Experience:** Intro walk-in zoom, lacquer-red hero with drifting canvas petals, six-item signature slider (`RATNAGIRI POUR`, `HOUSE ESPRESSO`, `ARAKU COLD BREW`, `PISTACHIO TART`, `COUNTRY LOAF`, `BURNT BASQUE`) with translucent espresso dry-brush sweep transitions, wheel/drag/keyboard/autoplay navigation, fine SVG paper-grain overlay, and editorial `"SIX POURS. / SIX RITUALS."` menu.
- **Specialty Roastery Discovery Features (`#lab` & Counter Bag):**
  - Guided **Flavor Matchmaker** with 5-axis SVG sensory radar (`Acidity · Sweet · Body · Clarity · Finish`)
  - **Find My Roast** transparency dashboard with live SVG Bean-Temp & RoR curve, First Crack marker, Q-Score, Agtron, and QC notes
  - **Live Floor & Hourly Crowd Curve** (8 AM–9 PM SBR occupancy bars, roast/oven countdowns, and tilted front-desk note)
  - **Counter Pickup Bag** drawer with contextual pairing suggestions, 5% GST split, and demo pickup order token generator
- **Indian Specialty Café Identity (`#origins`, `#menu`, `#visit`):**
  - **Single-Estate Indian Origin Trail** (Chikmagalur, Araku Valley, Kodagu/Coorg, Nilgiris) with elevation, harvest window, shade canopy & farmer co-op notes
  - **Weekend Courtyard Calendar** with local-storage RSVP toggle (Brass Filter Kaapi Lab, SBR Morning Run, Sourdough Scoring & Acoustic Set)
  - **House Specials & Dietary Badges** (`100% VEG`, `EGGLESS`, `VEGAN`, `JAIN OK`) including Brass Filter Kaapi, Kolhapuri Jaggery Cold Brew, Cardamom Chai Affogato & Sourdough Bun Maska, paired with subtle Gujarati welcome accents (`સ્વાગત`)
  - **Visit Sindhu Bhavan Road Hub** with live IST Open/Closed indicator, UPI/RuPay/parking/Wi-Fi details, directions, 1-tap copy address, guest notes & collapsible FSSAI/Allergen/Privacy/Security policies
- **Production Security, SEO & PWA:**
  - Cloudflare Worker edge headers: strict `Content-Security-Policy`, `HSTS` (`preload`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`/`CORP`, method guards (`GET`/`HEAD`), immutable asset caching & `/.well-known/security.txt`
  - Full SEO: canonical URL, `en_IN` Open Graph + custom `1200×630` `og-cover.jpg`, Twitter Card, `IN-GJ` geo tags, `robots.txt`, `sitemap.xml` & `Schema.org/CafeOrCoffeeShop` JSON-LD
  - Installable PWA: `manifest.webmanifest`, generated PNG icons (`192`, `512`, `maskable-512`, `180` apple-touch-icon), `sw.js` offline cache & native Install App prompt
- **6 Live Functional Modules** (via the slide-over **Roastery Desk** drawer or `Ctrl+K` / `Cmd+K`):
  1. Spatial Roastery Walk-Through (4 stops)
  2. Booking & Bean Subscription Engine (with Owner Pricing Mode)
  3. Barista & Roast Studio (ratio calculator + headless brew timer)
  4. Member QR Bean Pass (rotating short-TTL QR payload, replay protection, rewards, offline queue)
  5. Wholesale & GST Ledger (B2B inquiry queue, CGST/SGST/IGST split, RFC 4180 CSV export)
  6. Live Floor & Batch Status (occupancy override, roast/bakehouse countdowns, Audit Log)
- **Local Demo Supabase Schema:** `supabase/migrations/001_kora_schema.sql` (12 RLS-enabled tables + idempotent RPCs) and `supabase/seed.sql` with redacted demo data. Runs locally with zero env vars via `localStorage`.

## Scripts

```bash
npm install
npm run dev           # Local dev server
npm test              # Unit tests for all 6 modules
npm run build         # Typecheck + production bundle -> dist/
npm run worker:dry-run
```

## Media Attribution

All backdrop plates and 5 of 6 isolated cutouts in `public/media/` were generated for this project. `item-basque.webp` is derived from a CC-licensed Wikimedia Commons photograph (`File:Baked Cheesecake - Jazz Kissa Lazy Bird 2025-04-19.jpg`).
