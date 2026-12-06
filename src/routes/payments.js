import { Router } from "express";
import crypto from "node:crypto";
import { pool } from "../db.js";
import config from "../config.js";
import { transfer } from "../services/ledger.js";

const router = Router();

router.post("/initialize", async (req, res, next) => {
  try {
    const { accountId, email, amount } = req.body; // amount in kobo
    const reference = "txn_" + crypto.randomUUID();

    await pool.query(
      "INSERT INTO payment (reference, account_id, amount) VALUES ($1, $2, $3)",
      [reference, accountId, amount],
    );

    const r = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.paystackSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, amount, reference }),
    });
    const body = await r.json();
    if (!body.status) throw new Error(body.message);

    res
      .status(201)
      .json({ reference, authorization_url: body.data.authorization_url });
  } catch (err) {
    next(err);
  }
});
// Put the id of your system "funding" account from 003 here
const FUNDING_ACCOUNT_ID = 0;

router.post("/webhook", async (req, res, next) => {
  try {
    // 1. Prove the message is from Paystack
    const hash = crypto
      .createHmac("sha512", config.paystackSecretKey)
      .update(req.rawBody)
      .digest("hex");
    if (hash !== req.headers["x-paystack-signature"])
      return res.sendStatus(401);

    // 2. Only care about successful payments
    const event = req.body;
    if (event.event !== "charge.success") return res.sendStatus(200);

    // 3. Claim the payment: only works if it is still pending
    const { reference, amount } = event.data;
    const claim = await pool.query(
      `UPDATE payment SET status = 'success'
       WHERE reference = $1 AND status = 'pending' AND amount = $2
       RETURNING account_id`,
      [reference, amount],
    );
    if (claim.rows.length === 0) return res.sendStatus(200);

    // 4. Credit the account
    const fundingRes = await pool.query(
      `SELECT id FROM accounts WHERE type <> 'user' ORDER BY id LIMIT 1`,
    );
    const fundingId = Number(fundingRes.rows[0].id);

    try {
      await transfer(
        fundingId,
        Number(claim.rows[0].account_id),
        amount,
        `Paystack ${reference}`,
      );
    } catch (err) {
      await pool.query(
        `UPDATE payment SET status = 'pending' WHERE reference = $1`,
        [reference],
      );
      throw err;
    }
    res.sendStatus(200);
  } catch (err) {
    next(err);
  }
});

export default router;
