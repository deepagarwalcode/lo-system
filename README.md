# Domain Renewal Automation (v1)

Simple and robust v1 for internal cold-email operations:
- Pull inboxes from Smartlead
- Filter warmup-off inboxes
- Extract and dedupe domains
- Detect provider via waterfall: GoDaddy -> Porkbun -> Spaceship
- Show expiry/risk/pricing in UI
- Manual approve + execute renewals
- Record idempotent renewal runs in MongoDB

## Architecture
- Backend: Node.js + Express + MongoDB
- Frontend: Next.js
- Auth: single shared username/password -> JWT
- No queue/Redis in v1 (synchronous execution)

## Setup

1. Install dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

2. Copy env template
```bash
cp backend/.env.example backend/.env
```

3. Set credentials in `backend/.env`
- `APP_USERNAME`, `APP_PASSWORD`
- `MONGO_URI`
- `SMARTLEAD_API_KEY`
- Provider keys for GoDaddy/Porkbun/Spaceship

4. Start MongoDB locally (example)
```bash
docker run --name domain-renewal-mongo -p 27017:27017 -d mongo:7
```

5. Run backend
```bash
npm run dev:backend
```

6. Run frontend
```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api npm run dev:frontend
```

## API contract (what it means)
This is just the request/response shape between frontend and backend.

### Auth
- `POST /api/auth/login`
  - body: `{ "username": "...", "password": "..." }`
  - response: `{ "token": "...", "username": "..." }`

### Scan
- `POST /api/scan/run`
  - header: `Authorization: Bearer <token>`
  - response: `{ "runId": "...", "totals": { ... }, "domains": [...] }`

### Quote
- `POST /api/renewals/quote`
  - body: `{ "domains": ["example.com"], "termYears": 1 }`
  - response: `{ "rows": [...], "totalEstimated": 100.0 }`

### Execute (idempotent)
- `POST /api/renewals/execute`
  - body: `{ "domains": ["example.com"], "termYears": 1, "idempotencyKey": "renew-..." }`
  - response: `{ "idempotentReplay": false, "run": { ... } }`

### History
- `GET /api/renewals/history`
  - response: `[ { "idempotencyKey": "...", "status": "completed", "summary": { ... } } ]`

## Important notes
- Porkbun renew is marked manual-only in this v1 adapter.
- Spaceship and GoDaddy quote/renew endpoint mappings should be validated in your exact account environment before production spend.
- Renewal execution currently runs inline in the API process for simplicity.

## Why no queue yet?
You can safely skip queue in v1 if:
- volume is small/moderate
- runs are manual and supervised
- occasional retries are acceptable

Move to queue later when you need background durability, retries across restarts, and higher throughput.
