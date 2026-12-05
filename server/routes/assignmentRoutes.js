const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const c = require("../controllers/assignmentController");

// Mounted at /api
const router = express.Router();

router.get("/courses/:courseId/assignments", protect, c.listForCourse);
router.post("/lessons/:lessonId/assignments", protect, authorize("instructor", "admin"), c.createAssignment);
router.put("/assignments/:id", protect, authorize("instructor", "admin"), c.updateAssignment);
router.delete("/assignments/:id", protect, authorize("instructor", "admin"), c.deleteAssignment);
router.put("/assignments/:id/submission", protect, authorize("learner"), c.submit);
router.get("/assignments/:id/submissions", protect, authorize("instructor", "admin"), c.listSubmissions);
router.patch("/submissions/:id/grade", protect, authorize("instructor", "admin"), c.grade);

module.exports = router;
