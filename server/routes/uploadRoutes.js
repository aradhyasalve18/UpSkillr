const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { signUpload } = require("../controllers/uploadController");

const router = express.Router();
router.post("/sign", protect, signUpload);

module.exports = router;
