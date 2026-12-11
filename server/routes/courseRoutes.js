const express = require("express");
const router = express.Router();

const {
  getCourses,
  getCourseBySlug,
  getMyCourses,
  createCourse,
  updateCourse,
  publishCourse,
  deleteCourse,
} = require("../controllers/courseController");

const { protect, optionalProtect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const {
  listCoursesRules,
  createCourseRules,
  updateCourseRules,
  courseIdRule,
} = require("../validators/courseValidators");

// ── Public routes ─────────────────────────────────────────────────────────

// GET /api/courses
router.get("/", listCoursesRules, validate, getCourses);

// ── Instructor-only routes ────────────────────────────────────────────────
// NOTE: /mine must come before /:slug or Express will match "mine" as a slug.

// GET /api/courses/mine
router.get("/mine", protect, authorize("instructor", "admin"), getMyCourses);

// POST /api/courses
router.post(
  "/",
  protect,
  authorize("instructor", "admin"),
  createCourseRules,
  validate,
  createCourse
);

// PUT /api/courses/:id
router.put(
  "/:id",
  protect,
  authorize("instructor", "admin"),
  updateCourseRules,
  validate,
  updateCourse
);

// PATCH /api/courses/:id/publish  (toggle draft ↔ published, AC-02)
router.patch(
  "/:id/publish",
  protect,
  authorize("instructor", "admin"),
  courseIdRule,
  validate,
  publishCourse
);

// DELETE /api/courses/:id
router.delete(
  "/:id",
  protect,
  authorize("instructor", "admin"),
  courseIdRule,
  validate,
  deleteCourse
);

// ── Public slug route (must be last) ─────────────────────────────────────

// GET /api/courses/:slug
router.get("/:slug", optionalProtect, getCourseBySlug);

module.exports = router;
