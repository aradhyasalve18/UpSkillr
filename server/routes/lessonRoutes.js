// Lesson endpoints nested under /api/courses and flat /api/lessons.

// Mount in server.js (Dev 1):
//   app.use("/api/courses", lessonRouter);  ← for /:courseId/lessons routes
//   app.use("/api/lessons", lessonRouter);  ← for /:id routes

const express = require("express");
const router = express.Router({ mergeParams: true });

const {
  getLessons,
  addLesson,
  updateLesson,
  deleteLesson,
  addResource,
  addQuizQuestion,
  gradeQuiz,
} = require("../controllers/lessonController");

const { protect, optionalProtect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const {
  addLessonRules,
  updateLessonRules,
  lessonIdRule,
  addResourceRules,
  addQuizQuestionRules,
} = require("../validators/courseValidators");

// ── Nested under /api/courses/:courseId/lessons ───────────────────────────

// GET  /api/courses/:courseId/lessons  (public for published; draft = instructor only)
router.get("/:courseId/lessons", optionalProtect, getLessons);

// POST /api/courses/:courseId/lessons
router.post(
  "/:courseId/lessons",
  protect,
  authorize("instructor", "admin"),
  addLessonRules,
  validate,
  addLesson
);

// ── Flat /api/lessons/:id routes ──────────────────────────────────────────

// PUT /api/lessons/:id
router.put(
  "/:id",
  protect,
  authorize("instructor", "admin"),
  updateLessonRules,
  validate,
  updateLesson
);

// DELETE /api/lessons/:id
router.delete(
  "/:id",
  protect,
  authorize("instructor", "admin"),
  lessonIdRule,
  validate,
  deleteLesson
);

// PATCH /api/lessons/:id/resources
router.patch(
  "/:id/resources",
  protect,
  authorize("instructor", "admin"),
  addResourceRules,
  validate,
  addResource
);

// PATCH /api/lessons/:id/quiz
router.patch(
  "/:id/quiz",
  protect,
  authorize("instructor", "admin"),
  addQuizQuestionRules,
  validate,
  addQuizQuestion
);

// POST /api/lessons/:id/quiz/grade  (learner scores a quiz without seeing the answer key)
router.post("/:id/quiz/grade", protect, lessonIdRule, validate, gradeQuiz);

module.exports = router;
