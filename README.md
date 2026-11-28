# BalanceBook - A Ledger API for money transfers

A backend API for managing user accounts and money transfers using a double-entry ledger. I built this to learn how real ledger systems handle balances, concurrent transfers, and data consistency in PostgreSQL — not just CRUD.

> **Status: Work in progress.** The core auth, account, and transfer flow works, but this is not production-ready yet. See Roadmap below for what I still plan to add.

## Tech Stack

- Node.js (TypeScript, ESM) + Express 5
- PostgreSQL + Drizzle ORM
- JWT auth with cookie / Bearer token, bcrypt for passwords
- Zod for request validation and env validation
- pnpm, tsx for development

## How It Works

There is no `balance` column anywhere. A balance is always calculated from the ledger:

```
balance = SUM(CREDIT entries) - SUM(DEBIT entries) for that account
```

Amounts are stored as `bigint` in minor units (e.g. `1050` = 10.50), so I avoid floating point issues with money.

Every transfer creates one `transactions` row and two `ledger_entries` rows (one DEBIT, one CREDIT) inside a single database transaction. If anything fails, the whole thing rolls back.

### Transfer flow

1. Lock both account rows with `SELECT ... FOR UPDATE`, ordered by account id. Ordering the locks is what prevents deadlocks when two transfers touch the same accounts in opposite directions, and the row lock prevents double-spend from concurrent requests.
2. Check the idempotency key inside the same transaction. If the key was already used and completed, return the original transaction instead of creating a duplicate.
3. Check both accounts are `ACTIVE` and use the same currency.
4. Check the sender's balance (calculated from the ledger, inside the lock).
5. Insert the transaction as `PENDING`, insert the debit/credit entries, then mark it `COMPLETED`.

There is also a system-user endpoint for initial funding. The system account is allowed to go negative by design — it is the source of funds — so that endpoint skips the balance check.

### Auth

- Passwords are hashed with bcrypt (cost 10, capped at 72 bytes because bcrypt ignores anything longer).
- JWT is issued on register/login and stored in a cookie, but the `Authorization: Bearer` header also works.
- On logout, the token hash (SHA-256) is stored in `revoked_tokens` so the token cannot be reused. Expired revoked tokens are cleaned up hourly in `server.ts`.
- A separate `systemUser` flag gates the initial-funds endpoint.

## Database Schema

| Table | Purpose |
|---|---|
| `users` | id, unique email, name, password hash, `systemUser` flag, timestamps |
| `accounts` | owner (`user_id`), status, currency (default USD) |
| `transactions` | from/to account, amount, status, unique `idempotency_key` |
| `ledger_entries` | account, transaction, type (CREDIT/DEBIT), amount |
| `revoked_tokens` | token hash, expiry — used for logout |

Enums: `account_status` (ACTIVE, FROZEN, CLOSED), `transaction_status` (PENDING, COMPLETED, FAILED, REVERSED), `ledger_type` (CREDIT, DEBIT).

Some design choices I made on purpose:

- Foreign keys use `ON DELETE RESTRICT` so accounts/transactions cannot be deleted while ledger history exists.
- Check constraints: `amount > 0` on transactions and ledger entries, and `from_account_id <> to_account_id`.
- Indexes on `accounts(user_id, status)`, `transactions(from/to_account_id)`, `ledger_entries(account_id, transaction_id)`, and `revoked_tokens(expires_at)`.
- `idempotency_key` is unique, which is the last line of defence against duplicate transfers even if application logic has a race.

## API

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | - | Register, returns JWT |
| POST | `/api/auth/login` | - | Login, returns JWT |
| POST | `/api/auth/logout` | - | Revoke current token |
| POST | `/api/accounts` | User | Create an account |
| GET | `/api/accounts` | User | List my accounts |
| GET | `/api/accounts/balance/:accountId` | Owner | Get derived balance |
| POST | `/api/transactions` | User | Transfer between accounts (needs `idempotencyKey`) |
| POST | `/api/transactions/system/initial-funds` | System user | Fund an account from the system account |

Example transfer:

```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "fromAccount": "<uuid>",
    "toAccount": "<uuid>",
    "amount": 1050,
    "idempotencyKey": "transfer-001"
  }'
```

## Getting Started

Prerequisites: Node.js 22+, pnpm, a running PostgreSQL database.

```bash
git clone https://github.com/shoabahamed/BackendLedger.git
cd BackendLedger
pnpm install
```

Create a `.env` file:

```env
DATABASE_URL=postgres://user:password@localhost:5432/backend_ledger
JWT_SECRET=some-long-random-secret
PORT=3000
NODE_ENV=dev
```

Email variables (`EMAIL_USER`, `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN`) are optional — the email service is written but the send calls are currently commented out.

```bash
pnpm db:push     # create tables from the Drizzle schema
pnpm dev         # http://localhost:3000
```

Other scripts: `pnpm build`, `pnpm start`, `pnpm typecheck`, `pnpm db:studio`.

## Project Structure

```
src/
  app.ts / server.ts      entry point, hourly revoked-token cleanup
  config/env.ts           Zod-validated environment variables
  db/schema/              Drizzle table definitions
  routes/                 route definitions
  controllers/            auth, account, transaction logic
  services/               ledger balance calculation, email
  middlewares/            auth, validation, error handling
  validators/             Zod schemas for request bodies/params
```

## Roadmap

Things I know are missing and plan to add next:

-  Transaction history endpoint (list transactions and ledger entries per account, with pagination)
-  Automated tests — especially for the transfer flow: successful transfer, insufficient balance, idempotent replay, concurrent double-spend
-  CI/CD pipeline (typecheck + tests on every push)
-  Structured logging (currently just `console.log` / `console.error`)
-  Account freeze/close endpoints (the `FROZEN` / `CLOSED` statuses exist in the schema but have no API yet)

## What I Learned Building This

- Why row-level locking (`FOR UPDATE`) matters for money, and how lock ordering prevents deadlocks
- How to design a ledger where balance is derived instead of stored, and the trade-offs of that
- Idempotency keys as a practical way to make retries safe
- The difference between application-level checks and database constraints — I use both, because the database is the final guarantee
- How Drizzle maps TypeScript types to Postgres enums, checks, and indexes
