# TempMail API

Self-hosted disposable email API with a built-in SMTP server — no external services, fully owned.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API + SMTP server
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional env: `SMTP_PORT` — SMTP server port (default: 2525)
- Optional env: `MAIL_DOMAIN` — primary mail domain (default: `tempmail.local`)
- Optional env: `MAIL_DOMAINS` — comma-separated list of allowed domains

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- SMTP: smtp-server + mailparser (fully self-hosted, no external mail service)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/mailboxes.ts` — Mailbox table schema
- `lib/db/src/schema/emails.ts` — Email/message table schema
- `artifacts/api-server/src/routes/mailbox.ts` — Mailbox CRUD routes
- `artifacts/api-server/src/routes/messages.ts` — Message routes
- `artifacts/api-server/src/lib/smtp.ts` — SMTP server (receives incoming email)
- `artifacts/api-server/src/lib/mailUtils.ts` — Address generation, domain helpers

## Architecture decisions

- SMTP server runs on port 2525 (configurable) alongside the HTTP API on the same process — no separate service needed
- Emails are stored in PostgreSQL with CASCADE deletes — deleting a mailbox removes all its messages
- Mailboxes have a configurable TTL (default 24h, max 30 days); expired mailboxes silently discard incoming mail
- Local part of email address is auto-generated using adjective+noun+4digits (e.g. `wildcat7831`) if not specified
- `attachments` field stored as JSONB array — metadata only (no binary storage); raw headers stored as text

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/mailbox` | Create new temp mailbox (random or custom address) |
| GET | `/api/mailbox/:address` | Get mailbox info + message count |
| DELETE | `/api/mailbox/:address` | Delete mailbox and all messages |
| GET | `/api/mailbox/:address/messages` | List messages (paginated) |
| GET | `/api/mailbox/:address/messages/:id` | Read a message (marks as read) |
| DELETE | `/api/mailbox/:address/messages` | Delete all messages |
| DELETE | `/api/mailbox/:address/messages/:id` | Delete a specific message |
| GET | `/api/domains` | List available mail domains |

## Product

A fully self-hosted disposable email service. Users can generate temporary email addresses, receive real emails sent to those addresses via SMTP, and read/manage messages through a clean REST API.

## Gotchas

- SMTP receives on port 2525 (not 25); for production use on port 25 you need root/CAP_NET_BIND_SERVICE and proper MX DNS records pointing to your server
- The `lib/api-zod/src/index.ts` barrel explicitly excludes `ListMessagesParams` from the types re-export to avoid a TS2308 collision with the Orval-generated Zod schema of the same name
- After any `openapi.yaml` change, always run codegen AND update `lib/api-zod/src/index.ts` if new query-param operations are added (they generate `*Params` types that can collide)
- `nodemailer` must NOT be in esbuild's `external` list — smtp-server depends on it internally

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
