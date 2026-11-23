// This is to test reoccuring transfer at once.
import { test, expect, beforeEach, afterAll } from "vitest";
import { pool } from "../src/db.js";
import { createAccount, send, balanceOf } from "./helpers.js";

beforeEach(async () => {
  await pool.query(
    "TRUNCATE accounts, transactions, entries RESTART IDENTITY CASCADE",
  );
});

afterAll(async () => {
  await pool.end();
});

test("50 parallel transfers never overdraw", async () => {
  const system = await createAccount("paystack_clearing", "system");
  const alice = await createAccount("Alice", "user");
  const bob = await createAccount("Bob", "user");
  await send(system, alice, 1000);

  const res = await Promise.all(
    Array.from({ length: 50 }, () => send(alice, bob, 100)),
  );

  expect(res.filter((r) => r.status === 201).length).toBe(10);
  expect(res.filter((r) => r.status === 422).length).toBe(40);
  expect(res.filter((r) => r.body.error?.code === "INSUFFICIENT_FUNDS").length).toBe(40);
  expect(await balanceOf(system) + await balanceOf(alice) + await balanceOf(bob)).toBe(0);
  expect(await balanceOf(alice)).toBe(0);
  expect(await balanceOf(bob)).toBe(1000);
}, 30000);
