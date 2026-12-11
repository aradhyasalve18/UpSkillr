const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { listDoubts, createDoubt, addMessage, setStatus } = require("../controllers/doubtController");

// Mounted at /api
const router = express.Router();

router.get("/courses/:courseId/doubts", protect, listDoubts);
router.post("/courses/:courseId/doubts", protect, createDoubt);
router.post("/doubts/:id/messages", protect, addMessage);
router.patch("/doubts/:id/status", protect, setStatus);

module.exports = router;
