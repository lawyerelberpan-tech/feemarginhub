# FeeMarginHub (`feemarginhub.com`)

Visual e-commerce & freelance platform fee calculator, reverse target pricing tool, and live ECB cross-border FX payout comparator.

## Features
- **14 Platform Calculators** (Etsy, Shopify, Amazon FBA, eBay, TikTok Shop, Poshmark, Depop, Mercari, Stripe, PayPal, Square, Upwork, Fiverr, Gumroad)
- **Forward Profit & Reverse Price Finder** with animated SVG donut chart and 14-platform profit leaderboard
- **83 Server-Rendered SEO Pages** (`/calculator/*`, `/compare/*`, `/currency/*`, `/guides/*`, `/sitemap.xml`)
- **Automated Daily ECB Exchange Rate Sync** via GitHub Actions (`.github/workflows/update-rates.yml`)

## Environment Variables
- `PORT` — HTTP port (default `8080`)
- `SITE_URL` — Canonical site origin (default `https://feemarginhub.com`)
- `ADSENSE_PUBLISHER_ID` — Optional Google AdSense publisher ID (e.g. `pub-1234567890123456`) for `/ads.txt` and ad slots

## Local Development
```bash
npm start
# Manual FX sync check:
npm run update-rates:dry
```
