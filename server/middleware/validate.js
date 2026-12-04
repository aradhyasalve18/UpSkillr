// Thin wrapper around express-validator's validationResult.
// Response shape on failure:
//   { success: false, errors: [{ field: "title", message: "..." }, ...] }

const { validationResult } = require("express-validator");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const formatted = errors.array().map((e) => ({
    field: e.path,
    message: e.msg,
  }));

  return res.status(422).json({ success: false, errors: formatted });
};

module.exports = validate;
