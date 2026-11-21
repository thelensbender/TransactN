import { test, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import config from "../src/config.js";
import { pool } from "../src/db.js";

beforeEach(async () => {
  await pool.query(
    "TRUNCATE accounts, transactions, entries RESTART IDENTITY CASCADE",
  );
});

afterAll(async () => {
  await pool.end();
});

async function createAccount(owner, type) {
  const res = await request(app)
    .post("/accounts")
    .set("x-api-key", config.API_KEY)
    .send({ owner, type });
  return Number(res.body.id);
}

function send(from, to, amount) {
  return request(app)
    .post("/transfers")
    .set("x-api-key", config.API_KEY)
    .send({ fromAccountId: from, toAccountId: to, amount });
}

async function balanceOf(id) {
  const res = await request(app)
    .get(`/accounts/${id}`)
    .set("x-api-key", config.API_KEY);
  return Number(res.body.balance);
}

test("funds a user from a system account", async () => {
  const system = await createAccount("paystack_clearing", "system");
  const alice = await createAccount("Alice", "user");

  const res = await send(system, alice, 1000);

  expect(res.status).toBe(201);
  expect(await balanceOf(alice)).toBe(1000);
  expect(await balanceOf(system)).toBe(-1000);
});

test("transfers between two users", async () => {
  const system = await createAccount("paystack_clearing", "system");
  const alice = await createAccount("Alice", "user");
  const bob = await createAccount("Bob", "user");
  await send(system, alice, 1000);

  const res = await send(alice, bob, 300);

  expect(res.status).toBe(201);
  expect(await balanceOf(alice)).toBe(700);
  expect(await balanceOf(bob)).toBe(300);
});

test("rejects a transfer above the balance", async () => {
  const alice = await createAccount("Alice", "user");
  const bob = await createAccount("Bob", "user");

  const res = await send(alice, bob, 500);

  expect(res.status).toBe(422);
  expect(res.body.error.code).toBe("INSUFFICIENT_FUNDS");
  expect(await balanceOf(alice)).toBe(0);
});

test("rejects the same account on both sides", async () => {
  const alice = await createAccount("Alice", "user");

  const res = await send(alice, alice, 100);

  expect(res.status).toBe(400);
});

test("rejects a transfer to an unknown account", async () => {
  const alice = await createAccount("Alice", "user");

  const res = await send(alice, 9999, 100);

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe("NOT_FOUND");
});

test("rejects bad amounts", async () => {
  const alice = await createAccount("Alice", "user");
  const bob = await createAccount("Bob", "user");

  for (const amount of [-5, 0, 1.5]) {
    const res = await send(alice, bob, amount);
    expect(res.status).toBe(400);
  }
});

test("statement pages through entries with a cursor", async () => {
  const system = await createAccount("paystack_clearing", "system");
  const alice = await createAccount("Alice", "user");
  await send(system, alice, 100);
  await send(system, alice, 200);
  await send(system, alice, 300);

  const page1 = await request(app)
    .get(`/accounts/${alice}/statement?limit=2`)
    .set("x-api-key", config.API_KEY);

  expect(page1.body.entries.length).toBe(2);
  expect(page1.body.nextCursor).not.toBeNull();

  const page2 = await request(app)
    .get(`/accounts/${alice}/statement?limit=2&cursor=${page1.body.nextCursor}`)
    .set("x-api-key", config.API_KEY);

  expect(page2.body.entries.length).toBe(1);
  expect(page2.body.nextCursor).toBeNull();
});