import { withEveryTransaction } from "../db.js";

export async function transfer(fromId, toId, amount, description) {
  return withEveryTransaction(async (client) => {
    const idResult = await client.query(
      `SELECT * FROM accounts WHERE id = ANY($1) ORDER BY id FOR UPDATE`,
      [[fromId, toId]],
    );

    if (idResult.rows.length < 2) {
      throw { status: 404, code: "NOT_FOUND", message: "Account not found" };
    }

    const sender = idResult.rows.find((row) => Number(row.id) === fromId);
    const receiver = idResult.rows.find((row) => Number(row.id) === toId);
    console.log("read", Date.now() % 100000, "balance:", sender.balance);
    // Compare currency
    if (sender.currency !== receiver.currency) {
      throw {
        status: 422,
        code: "CURRENCY_MISMATCH",
        message: "Sender and receiver currency aren't the same",
      };
    }

    // Sender balance is greater than amount
    if (sender.type === "user" && sender.balance < amount) {
      throw {
        status: 422,
        code: "INSUFFICIENT_FUNDS",
        message: "Account balance is lower than amount to transfer",
      };
    }
    await client.query("SELECT pg_sleep(0.05)");

    // Insert transaction to table
    const txResult = await client.query(
      `INSERT INTO transactions (kind, description)
      VALUES ('transfer', $1)
      RETURNING id`,
      [description],
    );
    const transactionId = txResult.rows[0].id;

    // Insert debit entry to entries table
    await client.query(
      `INSERT INTO entries (transaction_id, account_id, amount)
      VALUES ($1, $2, $3)`,
      [transactionId, fromId, -amount],
    );

    // Insert credit entry to entries table
    await client.query(
      `INSERT INTO entries (transaction_id, account_id, amount)
      VALUES ($1, $2, $3)`,
      [transactionId, toId, +amount],
    );

    // Update sender account balance
    await client.query(
      `UPDATE accounts SET balance = balance - $1 WHERE id = $2`,
      [amount, fromId],
    );

    // Update receiver account balance
    await client.query(
      `UPDATE accounts SET balance = balance + $1 WHERE id = $2`,
      [amount, toId],
    );

    return { transactionId, fromId, toId, amount };
  });
}
