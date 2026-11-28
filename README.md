# The Gent's Club — barbershop website

A responsive barbershop website built with Vite, React, TypeScript and Lucide icons, with a small Node.js API for bookings and services.

## Run locally

1. Install Node.js 20.12 or newer.
2. Copy `.env.example` to `.env` and set a unique `ADMIN_PASSWORD`.
3. In one terminal run `npm run server` to start the API at `http://localhost:3001`.
4. In a second terminal run `npm install` and `npm run dev`.
5. Open the local URL printed by Vite.

The API creates `data/barbershop.json` on first run. That file is ignored by Git and should be stored on a persistent volume for a deployed demo.

## Project structure

- `src/App.tsx` — page composition, shared app state and action handlers.
- `src/components/` — reusable site chrome, booking and owner dashboard UI.
- `src/components/sections/` — one component per major landing page section.
- `src/data/shop.ts` — demo service catalogue, gallery assets and booking helpers.
- `src/types/` — shared TypeScript domain and form types.
- `src/lib/api.ts` — typed browser client for the backend API.
- `src/styles.css` — formatted global and responsive styling.
- `server/` — dependency-free Node API and JSON-file data store.
- `data/` — local runtime data, created automatically and excluded from Git.

## API scope

- Public: `GET /` (API route list), `GET /api/health`, `GET /api/services`, `GET /api/availability`, `POST /api/bookings`.
- Owner: `POST /api/admin/login`, `GET /api/admin/bookings`, booking update/delete, and service create/update/delete routes.
- Owner routes require an eight-hour bearer session obtained with `ADMIN_PASSWORD`.
- The Vite development server forwards `/api` requests to port 3001.

This JSON-file store is a development foundation. A production deployment should move data to a managed database, use a persistent deployment setup, and add email delivery, availability conflict checks, request throttling and operational monitoring.

## Production build
Run `npm run build`. The output is generated in `dist/`.

## Included features
- Responsive desktop/mobile navigation
- Hero, about, service menu, category filters, gallery lightbox, team, reviews and contact/map sections
- Booking request form with date validation
- Live time-slot availability with server-side overlap checks across requested services and barber choices
- Backend stored bookings and services
- Owner dashboard for booking status, rescheduling, deletion and service creation/removal
- Owner booking workflow with pending, confirmed, cancelled and completed statuses, plus editing and rescheduling
- Basic page title, description and theme metadata
- Click-to-call/phone display, Instagram link placeholder and Google Maps directions/embed

## Important production work still required
Before selling/deploying for a real client:
- Replace the local JSON data store with a managed database and configure persistent backups.
- Add real email notifications and booking confirmations.
- Move slot reservations to a transactional managed database before running multiple backend instances.
- Replace all placeholder business details, opening hours, prices, staff, testimonials and images with client-approved material.
- Replace the demo map location and social links.
- Add a privacy notice, cookie handling if required, accessibility review and real SEO/local business details.
- Ensure the client owns their domain, hosting and third-party accounts.

All ratings, reviews, staff, contact details, address and prices are fictional placeholders. Do not present them as real business claims.
