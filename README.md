# The Gent's Club — barbershop website

A responsive barbershop website built with Vite, React, TypeScript and Lucide icons, with a small Node.js API for bookings and services.

Live demo: https://gents-club-demo.vercel.app/

## Run locally

1. Install Node.js 20.12 or newer.
2. If `.env` does not exist, copy `.env.example` to `.env`; set a unique `ADMIN_PASSWORD` and the email settings you want to use.
3. In one terminal run `npm run server` to start the API at `http://localhost:3001`.
4. In a second terminal run `npm install` and `npm run dev`.
5. Open the local URL printed by Vite.

The API creates `data/barbershop.json` locally when Supabase is not configured. Vercel uses Supabase so booking data persists across serverless invocations.

## Project structure

- `src/App.tsx` — page composition, shared app state and action handlers.
- `src/components/` — reusable site chrome, booking and owner dashboard UI.
- `src/components/sections/` — one component per major landing page section.
- `src/data/shop.ts` — demo service catalogue, gallery assets and booking helpers.
- `src/types/` — shared TypeScript domain and form types.
- `src/lib/api.ts` — typed browser client for the backend API.
- `src/styles.css` — formatted global and responsive styling.
- `server/` — dependency-free Node API and JSON-file data store.
- `api/` — Vercel serverless API entry point.
- `supabase/schema.sql` — database schema and atomic appointment reservation function.
- `data/` — local runtime data, created automatically and excluded from Git.

## API scope

- Public: `GET /` (API route list), `GET /api/health`, `GET /api/services`, `GET /api/availability`, `POST /api/bookings`.
- Owner: `POST /api/admin/login`, `GET /api/admin/bookings`, booking update/delete, and service create/update/delete routes.
- Owner test email: `POST /api/admin/test-email` sends a one-off message to `SHOP_NOTIFICATION_EMAIL`.
- Owner routes require an eight-hour bearer session obtained with `ADMIN_PASSWORD`.
- The Vite development server forwards `/api` requests to port 3001.
- Production uses same-origin `/api` routes on the Vercel domain; `localhost:3001` is only for local development.
- Transactional emails use the Resend REST API when its environment variables are configured.

For Vercel, create a Supabase project, run `supabase/schema.sql` in its SQL editor, and configure `SUPABASE_URL` plus either `SUPABASE_SECRET_KEY` (preferred) or `SUPABASE_SECRET_KEY` (legacy) in the Vercel project settings. If both are set, `SUPABASE_SECRET_KEY` takes precedence. Also configure `ADMIN_PASSWORD`, `AUTH_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, and `SHOP_NOTIFICATION_EMAIL`. Use a sender address from a domain verified with Resend. The local JSON store is for development only.

After the database and environment variables are configured, install the Vercel CLI, run `vercel login`, link this project with `vercel link`, then deploy with `vercel --prod`.

## Production build
Run `npm run build`. The output is generated in `dist/`.

## Included features
- Responsive desktop/mobile navigation
- Hero, about, service menu, category filters, gallery lightbox, team, reviews and contact/map sections
- Booking request form with date validation
- Custom calendar picker and AM/PM appointment times
- Persistent dark and light theme preference
- Live time-slot availability with server-side overlap checks across requested services and barber choices
- Backend stored bookings and services
- Owner dashboard for booking status, rescheduling, deletion and service creation/removal
- Owner booking workflow with pending, confirmed, cancelled and completed statuses, plus editing and rescheduling
- Basic page title, description and theme metadata
- Click-to-call/phone display, Instagram link placeholder and Google Maps directions/embed

## Remaining production work

- Set up Supabase and Resend for the client and add their production secrets to Vercel.
- Add email delivery retry visibility, request rate limiting, and operational monitoring.
- Replace all placeholder business details, opening hours, prices, staff, testimonials and images with client-approved material.
- Replace the demo map location and social links.
- Add a privacy notice, cookie handling if required, accessibility review and real SEO/local business details.
- Ensure the client owns their domain, hosting and third-party accounts.

All ratings, reviews, staff, contact details, address and prices are fictional placeholders. Do not present them as real business claims.
