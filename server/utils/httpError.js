/** Create an Error carrying an HTTP status for the central error handler. */
module.exports = function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
};
