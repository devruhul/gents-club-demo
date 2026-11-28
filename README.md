# The Gent's Club — React + TypeScript website demo

A responsive, single-page barbershop website concept built with Vite, React, TypeScript and Lucide icons.

## Run locally
1. Install Node.js (LTS).
2. Extract this folder.
3. Open a terminal in this folder.
4. Run `npm install`
5. Run `npm run dev`
6. Open the local URL printed by Vite.

## Production build
Run `npm run build`. The output is generated in `dist/`.

## Included features
- Responsive desktop/mobile navigation
- Hero, about, service menu, category filters, gallery lightbox, team, reviews and contact/map sections
- Booking request form with date validation
- Local browser storage for demo bookings and service menu
- Demo owner dashboard to view/delete booking requests and add/remove services
- Demo owner booking workflow with pending, confirmed, cancelled and completed statuses, plus editing and rescheduling
- Basic page title, description and theme metadata
- Click-to-call/phone display, Instagram link placeholder and Google Maps directions/embed

## Demo access
Client area password: `demo123`

## Important production work still required
This is a front-end demo, not a production booking system. Booking data is stored only in the visitor's browser and is not sent to the business. The dashboard password is a demonstration gate, not secure authentication. Before selling/deploying for a real client:
- Add a backend/database and secure owner authentication.
- Add server-side booking validation, availability management, and real email notifications and booking confirmations. Dashboard status changes and edits currently stay in this browser and do not contact customers.
- Replace all placeholder business details, opening hours, prices, staff, testimonials and images with client-approved material.
- Replace the demo map location and social links.
- Add a privacy notice, cookie handling if required, accessibility review and real SEO/local business details.
- Ensure the client owns their domain, hosting and third-party accounts.

All ratings, reviews, staff, contact details, address and prices are fictional placeholders. Do not present them as real business claims.
