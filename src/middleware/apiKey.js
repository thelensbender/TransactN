import config from "../config.js";

// This middleware confirms the request API key is valid
export const apiKey = (req, res, next) => {
  const reqAPIKey = req.header("x-api-key");
  const validAPIKey = config.API_KEY;

  if (!reqAPIKey || reqAPIKey !== validAPIKey) {
    const error = {status: 401, code: "UNAUTHORIZED", message: "Invalid or missing API key" };
    return next(error);
  }

  next()
};
