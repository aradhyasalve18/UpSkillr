const express = require("express");
const { getStats, getActivity } = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/activity", getActivity);

module.exports = router;
