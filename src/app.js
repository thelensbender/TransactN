import express from "express";

import { apiKey } from "./middleware/apiKey.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { default as accountRoutes } from "./routes/accounts.js";
import { default as transferRoutes } from "./routes/transfers.js";
import { default as paymentRoutes } from "./routes/payments.js";

const app = express();

// Middleware
// Express middleware for parsing json
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use(express.static("public"));

// API key check for everything except the Paystack webhook
app.use((req, res, next) => {
  if (req.path === "/payments/webhook") return next();
  return apiKey(req, res, next);
});


// Route
app.use("/accounts", accountRoutes);
app.use("/transfers", transferRoutes);
app.use("/payments", paymentRoutes);

app.use(errorHandler);

// Confirms the server is running
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

export default app;
