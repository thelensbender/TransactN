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
    return next({ status: 400, code: "VALIDATION_ERROR", message: "Invalid ID" });
  }

  try {
    const result = await pool.query(
      `SELECT * FROM accounts WHERE id = $1`,
      [id],
    );

    if (result.rows.length === 0) {
      return next({ status: 404, code: "NOT_FOUND", message: "Account not found" });
    }
    res.status(200).json(result.rows[0])
  } catch (error) {
    next(error);
  }
});

export default router;
