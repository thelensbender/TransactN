import request from "supertest";
import app from "../src/app.js";
import config from "../src/config";

export async function createAccount(owner, type) {
  const res = await request(app)
    .post("/accounts")
    .set("x-api-key", config.API_KEY)
    .send({ owner, type });
  return Number(res.body.id);
}

export function send(from, to, amount) {
  return request(app)
    .post("/transfers")
    .set("x-api-key", config.API_KEY)
    .send({ fromAccountId: from, toAccountId: to, amount });
}

export async function balanceOf(id) {
  const res = await request(app)
    .get(`/accounts/${id}`)
    .set("x-api-key", config.API_KEY);
  return Number(res.body.balance);
}