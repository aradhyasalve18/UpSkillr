const express = require("express");
const { body } = require("express-validator");
const { register, login, me, updateProfile } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();

const registerRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 80 })
    .withMessage("Name cannot exceed 80 characters"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("A valid email address is required")
    .toLowerCase(),
  body("password")
    .isString()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long"),
  body("role")
    .optional()
    .isIn(["learner", "instructor", "admin"])
    .withMessage("Role must be learner or instructor"),
];

const loginRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("A valid email address is required")
    .toLowerCase(),
  body("password")
    .isString()
    .notEmpty()
    .withMessage("Password is required"),
];

router.post("/register", registerRules, validate, register);
router.post("/login", loginRules, validate, login);
router.get("/me", protect, me);
router.put("/profile", protect, updateProfile);

module.exports = router;
