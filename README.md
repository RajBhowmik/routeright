# RouteRight — Compliance-Aware Multi-Carrier Shipping

RouteRight filters ineligible carriers before label generation — so supplements, CBD, alcohol, and hazmat sellers never face a rejected label or surprise eligibility drop mid-shipment cycle.

## Features

- **Real-time eligibility filter** — Know which carriers accept your product class before generating a label
- **Compliant label generation** — Regulatory endorsements (DOT-HAZMAT, DSHEA, adult-signature, hemp-compliance) pre-populated
- **Multi-carrier rate shopping** — Compare rates across 40+ regional and national carriers (eligible subset only)
- **Shopify and Amazon ingest** — Orders flow in with automatic commodity-type tagging
- **Carrier change alerting** — Get notified when a carrier changes eligibility rules
- **AI classification** — Describe a product, get its commodity type via Claude

## Quick Start — One Command

    cp .env.example .env
    docker compose up --build

The app will be available at http://localhost:3001.

## Manual Development Setup

Backend:

    cd backend
    cp .env.example .env
    npm install
    npx prisma migrate dev --name init
    npm run dev

Frontend (separate terminal):

    cd frontend
    npm install
    npm run dev

Frontend dev server runs at http://localhost:5173 with API proxy to port 3001.

## Getting Started

1. Open the app and click "Start shipping" to create an account
2. Click "Seed carriers" on the dashboard to populate 12 carriers with eligibility rules
3. Add products with commodity types (General, Supplements, CBD, Alcohol, Hazmat)
4. Create orders and rate-shop across eligible carriers
5. Generate compliant labels with pre-populated regulatory endorsements

## Tech Stack

- Backend: Node.js, Express, Prisma ORM, PostgreSQL
- Frontend: React, Vite, Tailwind CSS, Framer Motion
- AI: Anthropic Claude (commodity classification)
- Design: Bento Showcase mood — Apple keynote asymmetric tile grid

## Environment Variables

- DATABASE_URL — PostgreSQL connection string
- JWT_SECRET — Secret for JWT token signing
- ANTHROPIC_API_KEY — Anthropic API key for AI classification (optional)
- PORT — Server port (default: 3001)
- NODE_ENV — Environment (development/production)