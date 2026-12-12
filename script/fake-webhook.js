import crypto from "node:crypto";
import config from "../src/config.js";

const [reference, amount] = process.argv.slice(2);

const body = JSON.stringify({
  event: "charge.success",
  data: { reference, amount: Number(amount) },
});

const signature = crypto
  .createHmac("sha512", config.paystackSecretKey)
  .update(body)
  .digest("hex");

const res = await fetch("http://localhost:5000/payments/webhook", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-paystack-signature": signature,
  },
  body,
});

console.log("status:", res.status);