import express from "express";
import { z } from "zod";
import { transfer } from "../services/ledger.js";

const router = express.Router();

const transferSchema = z.object({
  fromAccountId: z.number().int().positive(),
  toAccountId: z.number().int().positive(),
  amount: z.number().int().positive(),
  description: z.string().optional(),
});

router.post("/", async (req, res, next) => {
  console.log("route", Date.now() % 100000)
  const transferDetails = transferSchema.safeParse(req.body);
  if (!transferDetails.success) {
    const error = {
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid transfer details",
    };
    return next(error);
  }

  if (transferDetails.data.fromAccountId === transferDetails.data.toAccountId) {
    return next({
      status: 400,
      code: "SAME_ID",
      message: "Sender and receiver id are the same",
    });
  }

  try {
    const result = await transfer(
      transferDetails.data.fromAccountId,
      transferDetails.data.toAccountId,
      transferDetails.data.amount,
      transferDetails.data.description,
    );
    res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
});

export default router;
