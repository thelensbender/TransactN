import express from "express";
import { z } from "zod";
import { pool } from "../db.js";

const router = express.Router();

const createAccountSchema = z.object({
  owner: z.string().min(1),
  type: z.enum(["user", "system"]),
  currency: z.string().length(3).default("NGN"),
});

// Create account
router.post("/", async (req, res, next) => {
  const accountDetails = createAccountSchema.safeParse(req.body);
  if (!accountDetails.success) {
    const error = {
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Fails to validate account details",
    };
    return next(error);
  }

  try {
    const accountQuery = await pool.query(
      `INSERT INTO accounts (owner, type, currency)
      VALUES ($1, $2, $3)
      RETURNING *
      `,
      [
        accountDetails.data.owner,
        accountDetails.data.type,
        accountDetails.data.currency,
      ],
    );
    res.status(201).json(accountQuery.rows[0]);
  } catch (error) {
    return next(error);
  }
});

// Get account by ID
router.get("/:id", async (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return next({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid ID",
    });
  }

  try {
    const result = await pool.query(`SELECT * FROM accounts WHERE id = $1`, [
      id,
    ]);

    if (result.rows.length === 0) {
      return next({
        status: 404,
        code: "NOT_FOUND",
        message: "Account not found",
      });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Account statement
router.get("/:id/statement", async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return next({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid ID",
    });
  }

  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const cursor = req.query.cursor ? Number(req.query.cursor) : null;
  if (cursor !== null && (!Number.isInteger(cursor) || cursor <= 0)) {
    return next({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid cursor",
    });
  }

  try {
    const account = await pool.query("SELECT id FROM accounts WHERE id = $1", [
      id,
    ]);
    if (account.rows.length === 0) {
      return next({
        status: 404,
        code: "NOT_FOUND",
        message: "Account not found",
      });
    }

    const params = [id, limit + 1];
    let cursorClause = "";
    if (cursor !== null) {
      params.push(cursor);
      cursorClause = "AND id < $3";
    }

    const result = await pool.query(
      `SELECT * FROM entries
       WHERE account_id = $1 ${cursorClause}
       ORDER BY id DESC
       LIMIT $2`,
      params,
    );

    const hasMore = result.rows.length > limit;
    const entries = hasMore ? result.rows.slice(0, limit) : result.rows;
    const nextCursor = hasMore ? entries[entries.length - 1].id : null;

    res.status(200).json({ entries, nextCursor });
  } catch (error) {
    next(error);
  }
});
export default router;
