// This middleware makes the api response consistently send error in JSON format like the other responses
export const errorHandler = (error, req, res, next) => {
  const status = error.status || 500;
  if(status === 500) {
    res.status(status).json({"error" : {"code" : "INTERNAL_ERROR", "message": "Something went wrong"}})
    console.error(error);
    return
  }
  res.status(status).json({"error" : {"code" : error.code, "message": error.message}})
}