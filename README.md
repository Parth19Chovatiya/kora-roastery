# Kora Roastery & Bakehouse

Editorial single-page café experience and local-demo operations suite for **Kora Roastery & Bakehouse** (Sindhu Bhavan Road, Ahmedabad), built with React, TypeScript, Vite, and deployed as static assets on Cloudflare Workers (`kora-roastery`).

## What's Inside

- **Visual Experience:** Intro walk-in zoom, lacquer-red hero with drifting canvas petals, six-item signature slider (`RATNAGIRI POUR`, `HOUSE ESPRESSO`, `ARAKU COLD BREW`, `PISTACHIO TART`, `COUNTRY LOAF`, `BURNT BASQUE`) with translucent espresso dry-brush sweep transitions, wheel/drag/keyboard/autoplay navigation, fine SVG paper-grain overlay, and editorial `"SIX POURS. / SIX RITUALS."` menu.
- **Specialty Roastery Discovery Features (`#lab` & Counter Bag):**
  - Guided **Flavor Matchmaker** with 5-axis SVG sensory radar (`Acidity · Sweet · Body · Clarity · Finish`)
  - **Find My Roast** transparency dashboard with live SVG Bean-Temp & RoR curve, First Crack marker, Q-Score, Agtron, and QC notes
  - **Live Floor & Hourly Crowd Curve** (8 AM–9 PM SBR occupancy bars, roast/oven countdowns, and tilted front-desk note)
  - **Counter Pickup Bag** drawer with contextual pairing suggestions, 5% GST split, and demo pickup order token generator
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
