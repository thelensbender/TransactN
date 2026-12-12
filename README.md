# TransactN

A payments-style double-entry ledger service. Every movement of money is recorded as balanced debit and credit entries, so money never appears or disappears. Users can top up their account through Paystack (test mode).

**Live demo:** <https://transactn.onrender.com/>

The demo runs on Render's free tier, so the first load can take up to a minute while the server wakes up.

## Stack

- Node.js and Express
- PostgreSQL (plain SQL migrations)
- Paystack (test mode)
- Vitest for tests
- A small single-page UI in `public/index.html`, served by the same Express server

## Try the demo

1. Paste the API key into the key box.
2. Create an account.
3. Add money with Paystack. Test card: `4084 0840 8408 4081`, any future expiry, CVV `408`, PIN `0000`, OTP `123456`.
4. Press **Load account** to see the new balance.
5. Create a second account and send money between them. The statement shows every entry.

## How it works

- **Double entry:** each transfer creates one transaction with two entries, a debit and a credit. A database trigger rejects any transaction whose entries do not add up to zero.
- **Append-only entries:** a trigger blocks updates and deletes on the entries table.
- **No overspending:** user accounts cannot go below zero (database check), and transfers lock both accounts with `SELECT ... FOR UPDATE` so two transfers cannot spend the same balance.
- **No deadlocks:** accounts are always locked in `ORDER BY id`.
- **Paystack top-ups:** the money is credited only when Paystack's webhook arrives. The webhook checks the HMAC-SHA512 signature, matches the saved amount, and claims the payment with `UPDATE ... WHERE status = 'pending'`, so a repeated webhook credits the account only once. The money comes from the `paystack_clearing` system account.

More detail on these choices is in `DECISIONS.md`.

## API

All routes except the webhook need the header `x-api-key`.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/accounts` | Create an account (`owner`, `type`, `currency`) |
| GET | `/accounts/:id` | Get an account and its balance |
| GET | `/accounts/:id/statement` | List an account's entries |
| POST | `/transfers` | Transfer money (`fromAccountId`, `toAccountId`, `amount`, `description`) |
| POST | `/payments/initialize` | Start a Paystack payment (`accountId`, `email`, `amount`) |
| POST | `/payments/webhook` | Called by Paystack, protected by its signature |

Amounts are in kobo (the smallest unit). 50000 kobo is ₦500.

## Run it locally

```
npm install
```
Create a `.env` file:
```
PORT=5000
DATABASE_URL=postgres://...
TEST_DATABASE_URL=postgres://...
API_KEY=choose-a-strong-value
PAYSTACK_SECRET_KEY=sk_test_...
```
Then:
```
npm run migrate
npm run dev
```
Never commit `.env`.

## Test

```
npm run migrate:test
npm test
```

## Test the webhook locally

Paystack cannot reach `localhost`, so locally you can send a signed fake webhook instead:
```
node script/fake-webhook.js <reference> <amount>
```

## Known limits

- Paystack is in test mode only.
- The UI is a simple demo page, and the API key is typed into it by hand.