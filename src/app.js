import express from 'express';

import { apiKey } from './middleware/apiKey.js';
import { errorHandler } from './middleware/errorHandler.js';
import {default as accountRoutes} from './routes/accounts.js';
import {default as transferRoutes} from './routes/transfers.js';

const app = express();

// Middleware
// Express middleware for parsing json
app.use(express.json())
app.use(apiKey);

// Route
app.use("/accounts", accountRoutes);
app.use("/transfers", transferRoutes);


app.use(errorHandler);

// Confirms the server is running
app.get("/health", (req, res)=> {
  res.status(200).json({status: "ok"})
})



export default app;