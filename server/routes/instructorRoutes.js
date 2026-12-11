const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const c = require("../controllers/instructorController");

const router = express.Router();
router.use(protect, authorize("instructor", "admin"));

router.get("/overview", c.overview);
router.get("/students", c.students);
router.get("/doubts", c.doubts);
router.get("/submissions", c.submissions);

module.exports = router;
