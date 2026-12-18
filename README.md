# Horanet24 — Marketplace for Local Services

حورانت۲۴ یک بازار خدمات فارسی و موبایل‌محور است. مشتری خدمت را جست‌وجو می‌کند، مراکز تأییدشده را مقایسه می‌کند و از صفحه اختصاصی مرکز درخواست سفارش می‌فرستد.

## Current implementation
- Persian RTL mobile-first PWA homepage.
- Live service and category catalogue from Supabase.
- Public center discovery: only verified and published providers are listed.
- Provider onboarding and dashboard: create a center profile, edit details, add/remove services, and view incoming orders.
- Public center page: `center.html?slug={provider-slug}`.
- Customer order history: `orders.html`.
- Central marketplace administration: `admin-marketplace.html` for provider review and order oversight.
- AI assistant uses active service catalogue data and returns matching verified centers only after the user specifies a city.
- Provider and customer order status transitions are handled by a trusted Edge Function.
- The founder profile remains available at `founder.html`.

## Backend
Supabase project: `iqrgqkluuhbyphtihsls` (region: `ap-northeast-2`).
Existing customer/content tables and functions are retained. Marketplace-specific tables are additive:
- `providers`, `provider_members`, `provider_services`
- `marketplace_leads`, `marketplace_lead_items`
- `marketplace_orders`, `marketplace_order_items`, `marketplace_order_events`
- `provider_wallets`, `provider_wallet_transactions`

All new marketplace tables have RLS enabled. Direct browser writes to orders, leads and wallet ledger are blocked. The Edge Function `horanet-marketplace` verifies the user and performs order creation/status changes. Its SQL RPCs run as invoker and are executable only by `service_role`.

The AI assistant function `horanet-assistant` reads the real service catalogue and verified/published provider listings. It must not invent centers or prices.

## Security
- Never expose Supabase secret/service-role keys in browser code.
- Provider verification/publication is controlled by central administration.
- Customers see their own orders; providers see only their own orders.
- A submitted order is not automatically charged to the provider. Lead validity and dispute rules must be approved before billing is enabled.
- Do not request passwords, OTP codes, payment card details or identity document images in chat.

## Build and deployment
The build creates `dist/`:
- `npm install`
- `npm run build`

GitHub Actions workflow: `.github/workflows/pages.yml`. It builds pull requests and feature branches; production deployment runs only from `main`. GitHub Pages must be configured to deploy from GitHub Actions.

## Product boundaries for MVP
- No native Android/iOS apps.
- No online payments or automated settlement.
- No advanced accounting.
- No fabricated providers, ratings, prices or availability.
- SMS provider selection and domestic hosting are deferred until connectivity and operational requirements are measured.

See:
- [Architecture and roadmap](docs/HORANET24-ARCHITECTURE.md)
- [Outsourcing brief](docs/OUTSOURCING-BRIEF.md)
- [Marketplace database foundation](supabase/migrations/20261218_marketplace_foundation.sql)
