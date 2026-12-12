# Ringback

Missed-call callbacks for electricians, plumbers, and HVAC crews.

You are on a job. The phone rings. Ringback saves the missed call, texts the customer back in your company name, and keeps a callback list sorted by urgency and how long they have been waiting.

Each contractor signs up for their own business. Customers, calls, notes, and texts stay on that account. Incoming Twilio webhooks are routed by the number that was called.

## Quick start

Requires Node 22.

```bash
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:3000.

- **Try the live demo** opens a sample shop, Hart Electric, with missed calls, a job, and to-dos. No Twilio account needed.
- **Create your account** starts a real business: name, cell, auto-text, reminder threshold, and Twilio number.

Demo login, if you want to type it: `mike@hartelectric.example` / `callback-demo`

`npm run dev` creates the database and loads the sample shop when `DEMO_MODE=true` and it is not already there.

Reset the sample data from Settings inside the demo, or wipe the local database:

```bash
npm run db:reset
```

## What you can do

- Public landing page and self-serve sign-up
- Short setup: business name, trade, your cell, timezone, auto-text template, reminder threshold, Twilio number
- Missed-call webhook (Twilio Voice). Saves the caller, time, recording URL, and transcript, and matches an existing client by phone
- Immediate auto-text from your template. Replies are filed on that callback
- Callback list sorted by urgency, then wait time. Statuses: new, called back, scheduled, closed, lost. Notes, tap-to-call, tap-to-text, snooze
- Today view: callbacks that are due, jobs, and to-dos
- Reminders by text to your cell and in the app, when a callback waits past the threshold you set
- Client list with phone, address, notes, and call history
- A trial subscription row per business, ready for billing later. Nothing is charged

## Demo mode

`DEMO_MODE=true` (the default in `.env.example`):

- The public demo button and Hart Electric sample data are available
- **Simulate a missed call** logs a call and the auto-text without contacting Twilio
- Texts are stored in the app instead of sent, until Twilio credentials are set
- Unsigned webhooks are accepted only when `TWILIO_AUTH_TOKEN` is empty

Set `DEMO_MODE=false` before you put this in front of real customers. With the auth token set, Twilio signatures are required even if demo mode is still on.

## Twilio

One platform Twilio account sends texts for every shop. Credentials live in the environment, not in the database. Each business types the Twilio number assigned to them during setup. That number has to live on this same Twilio account so outbound texts can use it as the From number.

### Webhooks on each number

In the Twilio console, open the phone number:

| Setting | Method | URL |
| --- | --- | --- |
| A call comes in | POST | `{PUBLIC_BASE_URL}/api/webhooks/twilio/voice` |
| A message comes in | POST | `{PUBLIC_BASE_URL}/api/webhooks/twilio/sms` |

`PUBLIC_BASE_URL` is the public https origin with no trailing slash. It has to match the URL Twilio calls, because that is the URL we use to check the signature.

The voice webhook answers with TwiML that takes a voicemail. Recording status and transcription are posted back to:

- `{PUBLIC_BASE_URL}/api/webhooks/twilio/recording`
- `{PUBLIC_BASE_URL}/api/webhooks/twilio/transcription`

Those URLs are included in the TwiML when `PUBLIC_BASE_URL` is set.

### How calls should reach the number

Best: put the Twilio number on the truck, the website, and the Google listing. Every call to it is a missed call you could not take on site. Ringback answers, records a message, and texts them back.

Also possible: ask the carrier to forward only when you do not answer (often `*61*TWILIONUMBER#` on GSM, and the cancel code `##61#`). The iPhone Call Forwarding setting forwards every call, not only the missed ones, so the phone in your pocket will stop ringing.

Do not point a Twilio number at the contractor's cell and also forward that cell back to Twilio. That loops.

### Local testing with a real number

Twilio cannot reach `localhost`. Use a tunnel and set `PUBLIC_BASE_URL` to that https origin, then restart the app.

Manual check against the demo shop number `+1 512 555 0199`:

```bash
curl -s -X POST http://localhost:3000/api/webhooks/twilio/voice \
  -d "From=%2B15125550177" \
  -d "To=%2B15125550199" \
  -d "CallSid=CA_manual_1" \
  -d "CallStatus=ringing"

curl -s -X POST http://localhost:3000/api/webhooks/twilio/sms \
  -d "From=%2B15125550177" \
  -d "To=%2B15125550199" \
  -d "Body=Need+a+panel+upgrade+quote" \
  -d "MessageSid=SM_manual_1"
```

The first response is TwiML. The call shows up on the Hart Electric callback list with the auto-text logged. The second response is empty TwiML, and the text is attached to that same callback. An unknown `To` number returns 404 and is not stored.

## Reminders

Opening Today checks the signed-in business. A scheduler should also call:

```bash
curl -s -X POST http://localhost:3000/api/cron/reminders \
  -H "Authorization: Bearer $CRON_SECRET"
```

Every five minutes is enough. The same pass from the command line:

```bash
npm run reminders
```

A callback is included when it is still new, not snoozed, and older than that business's threshold. Another text goes out after another full threshold if it is still waiting. The in-app notice is on Today. The text goes to the owner's cell from that business's Twilio number.

## Environment

See `.env.example`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite file. Local: `file:./dev.db` (relative to `prisma/`). Railway volume: `file:/data/ringback.db` |
| `DEMO_MODE` | `true` or `false` |
| `PUBLIC_BASE_URL` | Public origin Twilio calls |
| `TWILIO_ACCOUNT_SID` | Platform account. Blank in demo |
| `TWILIO_AUTH_TOKEN` | Platform token. When set, webhooks must be signed |
| `CRON_SECRET` | Bearer token for `/api/cron/reminders` |

## Tests

```bash
npm test
```

The suite covers phone matching, urgency, the auto-text template, per-number webhook routing, signature checks, reply threading, tenant isolation, trial subscriptions, and reminders.

## Deployment

### Railway

The repo includes a `Dockerfile` and `railway.json`. Do not rely on the container disk for SQLite. Add a volume mounted at `/data`.

| Setting | Value |
| --- | --- |
| Build | Dockerfile (`npm ci`, `prisma generate`, `next build`) |
| Start | `npm run start:railway` |
| Healthcheck | `GET /api/health` |
| Volume | `/data` |
| `DATABASE_URL` | `file:/data/ringback.db` |

`npm run start:railway` creates the SQLite directory, applies Prisma migrations, seeds the Hart Electric demo only when the database has no businesses and `DEMO_MODE=true`, then listens on `0.0.0.0` and `$PORT`.

Set `DEMO_MODE=true` for the public demo. Generate a long random `CRON_SECRET`. Leave the Twilio variables unset until a real account is connected. Set `PUBLIC_BASE_URL` to the Railway HTTPS origin when you turn Twilio on. Sessions are random tokens stored in the database, so there is no separate session secret.

### Any other Node host

Use a persistent disk. SQLite will not survive a serverless filesystem that forgets the file between requests.

```bash
npm install
npm run build
npm run start:railway
```

Set `DEMO_MODE=false`, real Twilio credentials, `PUBLIC_BASE_URL`, and a long `CRON_SECRET`. Point a cron job at `/api/cron/reminders`.

The models use plain strings rather than database enums, so moving to Postgres is a datasource change: set `provider = "postgresql"` and `DATABASE_URL` to the Postgres URL, then run `npx prisma db push`.

Billing is intentionally not wired up. Each business has a `Subscription` row (`plan`, `status`, and empty Stripe customer and subscription ids) so a paid plan can be attached later.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Apply the schema, seed the demo if needed, start Next.js |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Vitest |
| `npm run db:reset` | Delete the local database and reload the demo |
| `npm run db:reset-demo` | Reload Hart Electric sample data without deleting other businesses |
| `npm run reminders` | Run the reminder pass once |
