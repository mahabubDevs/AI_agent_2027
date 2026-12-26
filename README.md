# AI multi-tenant reply platform

Businesses automate Facebook comment, Messenger and WhatsApp replies, each with its own AI API
key (BYOK). TypeScript throughout: NestJS API, local MongoDB, React dashboard.

## Run it

Needs Node 22.18+ and MongoDB installed locally (no Docker).

    npm install
    npm run setup     # writes .env with fresh secrets
    npm start         # MongoDB, API, website reader and website

Website http://localhost:5180 · Super Admin http://localhost:5180/admin

    npm run seed:demo    # demo@example.com / demo-password-123 (API must be running)

    $env:ADMIN_EMAIL='you@example.com'; $env:ADMIN_PASSWORD='12+ characters'; npm run seed:admin

`npm test` (separate `aiagent_test` database), `npm run typecheck`, `npm run build`.

### MongoDB

`npm run db` starts `mongod` on 127.0.0.1:27018 with data in `.mongo/data`. To use another
server, change `MONGODB_URL` in `.env`. MongoDB 8.3 does not run on Windows 10; this machine
uses 8.0.40 unpacked in `%LOCALAPPDATA%\MongoDB-portable`. Authentication is off and the server
listens on this computer only. The deployed database has it on.

## Structure

    apps/api/src/core       config, database, tenant guard, security
    apps/api/src/common     guards' decorators, validation, shared CRUD base
    apps/api/src/modules    one folder per feature: module, controller, service, schema, dto
    apps/reader             turns a website into text, with a browser (Edge on Windows)
    apps/web/src/app        shell and module registry
    apps/web/src/shared     HTTP client and UI kit
    apps/web/src/modules    one folder per feature: pages, api, types, CSS module

Add an AI provider: one file in `apps/api/src/modules/ai/providers/`, listed in its `index.ts`.

## Where an answer comes from

1. An FAQ with the same question. 2. A learned answer. 3. The AI with products, FAQs, documents, offers and updates.
4. A second AI call with matching text from the business's website and Page posts. 5. A person.

The reader opens addresses that businesses typed. It holds no secrets, and on the server systemd keeps it from
the database and internal addresses.

## Tenant isolation

MongoDB has no row-level security (requirement SEC-4 asked for it), so isolation is enforced in
the application by `core/database/tenant-guard.plugin.ts`: any query on tenant data without a
tenant context fails. Cross-tenant queries must say `crossTenant` explicitly; review those.
Anyone with direct database access can read every business's messages.

## Connect Meta

**Connect with Facebook** (needs `PUBLIC_URL`): the Super Admin saves one Meta app under **Facebook app**,
after adding the redirect address shown there to its Facebook Login settings. Businesses then press a
button in **Channels**, sign in at Facebook and choose their Page.

A business can also use its own Meta app, and WhatsApp always works this way:

1. Each business uses its own Meta app. In **Channels**, save its App Secret.
2. In **Channels**, add the Page ID or WhatsApp phone number ID with its access token.
3. Press **Set up webhook** next to the Page. During development, first run a tunnel to port 4000 and
   enter its address. **Check connection** explains what is wrong when nothing arrives.

Check the current Graph API version (`META_GRAPH_URL`), messaging policies and app review steps
before going live.

## Deploy

`deploy/` holds everything used on the server. The app runs beside other projects without sharing
anything with them except nginx: its own user (`aiagent`), its own MongoDB with a password on
127.0.0.1:27027, the API on 127.0.0.1:4100 and its own nginx file.

| What | Where |
| --- | --- |
| Code | `/opt/aiagent/app` |
| Secrets (root only) | `/etc/aiagent` |
| Database, daily backups (one month) | `/var/lib/aiagent` |
| Browser of the reader | `/opt/aiagent/browsers`, `/opt/aiagent/browser-libs` (`deploy/install-browser.sh`) |
| Services | `aiagent-api`, `aiagent-reader`, `aiagent-mongo`, `aiagent-backup.timer` |

Update: `sh /opt/aiagent/app/deploy/update.sh` · Logs: `journalctl -u aiagent-api -n 50`

Keep a copy of `/etc/aiagent/api.env` somewhere safe. A backup cannot be fully used without its
`MASTER_KEY`.

## Not done

- Hermes Agent: `modules/messaging/reply-engine.ts` is where it plugs in.
- Online payment gateway: businesses send a payment reference and the Super Admin approves it.
- Email (verification, password reset), WhatsApp embedded signup, template messages.
- Semantic knowledge search (keyword overlap today), scanned-PDF text recognition.
- Off-server backups, load testing of the quality targets.

## Assumptions

- A trial lasts `TRIAL_DAYS` (14). An expired trial or cancelled plan stops automatic replies.
- The business approves Super Admin access to private content, for 1–72 hours.
- Any knowledge change retires all of that business's cached answers.
- Customer intent is an estimate: from the AI's answer, or keywords when no AI call is made.
