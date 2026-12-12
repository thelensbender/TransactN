# Problems encountered and Decisions

## PostgreSQL Local Setup and database creation

- I had problems with working with PostgreSQL on my local device, including installation. So AI gave me a step to step guide on how to do the installation and using it.
- I got stucked with creating a database with tables. This is my first time working with a local database. It was quite annoying.
- I had a problems with understanding things like connection pool, client, ("BEGIN", "COMMIT", "ROLLBACK"). I read from the postgres docs. (<https://node-postgres.com/features/pooling/>, <https://node-postgres.com/features/connecting>, <https://node-postgres.com/features/transactions>)

## Config

I used a config.js file because

- using process.env for a lot of files can cause an issue like Misspelling.
- Changing anything means I have update the change across files where they are used.

## SQL

I have never used SQL and starting to learn SQL from the basics while working on personal and group project, with joggling school activities is almost impossible. So, I wrote the SQL codes with the help of an AI. I tried writing similar queries using the sample that the AI gave. I also google searched for "How to..." when I got stucked.

## Testing

Writing the test code was a brain squeezing for me. Especially when this is my first time using SQL.

## Row locking on transfers

Every transfer read both account balances with `SELECT ... FOR UPDATE`, so two transfers on the same account can not read the same old balance and overspend it. Accounts are locked in `ORDER BY id`, so two transfers going in opposite directions cannot deadlock.

## Paystack top-ups

- A payment row is saved as `pending` before Paystack is called, so the webhook can find it later.
- Money is credited only when the webhook arrives, never on the user's redirect. The webhook is the trusted signal.
- Each webhook is checked with an HMAC-SHA512 signature using the secret key, so fake calls are rejected.
- Paystack can send the same event more than once. The payment is claimed with `UPDATE ... WHERE status = 'pending'`, so only the first one credits the account (idempotency).
- The webhook also checks that the paid amount matches the saved amount.
- Money comes from the `paystack_clearing` system account, so every top-up is still a balanced debit and credit.
