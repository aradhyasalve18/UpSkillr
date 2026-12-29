// express-validator rule chains for course and lesson routes.
// Import the array you need and spread it before the `validate` middleware in courseRoutes.js / lessonRoutes.js.

const { body, query, param } = require("express-validator");
const mongoose = require("mongoose");

// ─── Reusable helpers ──────────────────────────────────────────────────────

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

// Validates that :id / :courseId route params are valid Mongo ObjectIds
const validMongoId = (paramName) =>
  param(paramName)
    .custom(isObjectId)
    .withMessage(`${paramName} must be a valid id`);

// ─── Course validators ─────────────────────────────────────────────────────

const ALLOWED_LEVELS = ["Beginner", "Intermediate", "Advanced"];

/** POST /api/courses — create a new draft course */
const createCourseRules = [
  body("title")
    .trim()
    .notEmpty().withMessage("Title is required")
    .isLength({ max: 120 }).withMessage("Title cannot exceed 120 characters"),

  body("tagline")
    .trim()
    .notEmpty().withMessage("Tagline is required")
    .isLength({ max: 200 }).withMessage("Tagline cannot exceed 200 characters"),

  body("category")
    .trim()
    .notEmpty().withMessage("Category is required"),

  body("level")
    .optional()
    .isIn(ALLOWED_LEVELS)
    .withMessage(`Level must be one of: ${ALLOWED_LEVELS.join(", ")}`),

  body("outcomes")
    .optional()
    .isArray().withMessage("outcomes must be an array of strings"),

  body("outcomes.*")
    .optional()
    .isString().trim().notEmpty().withMessage("Each outcome must be a non-empty string"),

  body("requirements")
    .optional()
    .isArray().withMessage("requirements must be an array of strings"),

  body("heroColor")
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage("heroColor must be a valid hex colour, e.g. #2B3A67"),
];

/** PUT /api/courses/:id — update course details */
const updateCourseRules = [
  validMongoId("id"),

  body("title")
    .optional()
    .trim()
    .notEmpty().withMessage("Title cannot be blank")
    .isLength({ max: 120 }).withMessage("Title cannot exceed 120 characters"),

  body("tagline")
    .optional()
    .trim()
    .notEmpty().withMessage("Tagline cannot be blank")
    .isLength({ max: 200 }).withMessage("Tagline cannot exceed 200 characters"),

  body("level")
    .optional()
    .isIn(ALLOWED_LEVELS)
    .withMessage(`Level must be one of: ${ALLOWED_LEVELS.join(", ")}`),

  body("heroColor")
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage("heroColor must be a valid hex colour"),
];

/** PATCH /api/courses/:id/publish and DELETE /api/courses/:id */
const courseIdRule = [validMongoId("id")];

/** GET /api/courses — catalog query params */
const listCoursesRules = [
  query("page")
    .optional()
    .isInt({ min: 1 }).withMessage("page must be a positive integer")
    .toInt(),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage("limit must be between 1 and 50")
    .toInt(),

  query("level")
    .optional()
    .isIn(ALLOWED_LEVELS)
    .withMessage(`level must be one of: ${ALLOWED_LEVELS.join(", ")}`),

  // Sanitize search to a plain string — prevents ReDoS via raw RegExp
  query("search")
    .optional()
    .trim()
    .escape()
    .isLength({ max: 100 }).withMessage("search cannot exceed 100 characters"),
];

// ─── Lesson validators ─────────────────────────────────────────────────────

const ALLOWED_TYPES = ["video", "assessment"];
const ALLOWED_RESOURCE_TYPES = ["pdf", "doc", "ppt", "image", "csv", "link", "other"];

/** POST /api/courses/:courseId/lessons */
const addLessonRules = [
  validMongoId("courseId"),

  body("title")
    .trim()
    .notEmpty().withMessage("Lesson title is required")
    .isLength({ max: 150 }).withMessage("Lesson title cannot exceed 150 characters"),

  body("type")
    .optional()
    .isIn(ALLOWED_TYPES)
    .withMessage(`type must be one of: ${ALLOWED_TYPES.join(", ")}`),

  body("duration")
    .optional()
    .trim()
    .isLength({ max: 20 }).withMessage("duration string is too long"),

  body("videoUrl")
    .optional({ values: "falsy" })
    .trim()
    .isURL({ require_protocol: true })
    .withMessage("videoUrl must be a valid URL with protocol (http/https)"),
];

/** PUT /api/lessons/:id */
const updateLessonRules = [
  validMongoId("id"),

  body("title")
    .optional()
    .trim()
    .notEmpty().withMessage("Lesson title cannot be blank")
    .isLength({ max: 150 }).withMessage("Lesson title cannot exceed 150 characters"),

  body("type")
    .optional()
    .isIn(ALLOWED_TYPES)
    .withMessage(`type must be one of: ${ALLOWED_TYPES.join(", ")}`),

  body("order")
    .optional()
    .isInt({ min: 1 }).withMessage("order must be a positive integer")
    .toInt(),

  body("videoUrl")
    .optional({ values: "falsy" })
    .trim()
    .isURL({ require_protocol: true })
    .withMessage("videoUrl must be a valid URL with protocol (http/https)"),
];

/** PATCH /api/lessons/:id/resources */
const addResourceRules = [
  validMongoId("id"),

  body("title")
    .trim()
    .notEmpty().withMessage("Resource title is required"),

  body("type")
    .optional()
    .isIn(ALLOWED_RESOURCE_TYPES)
    .withMessage(`type must be one of: ${ALLOWED_RESOURCE_TYPES.join(", ")}`),

  body("url")
    .optional({ values: "falsy" })
    .trim()
    .isURL({ require_protocol: true })
    .withMessage("url must be a valid URL with protocol"),
];

/** PATCH /api/lessons/:id/quiz */
const addQuizQuestionRules = [
  validMongoId("id"),

  body("question")
    .trim()
    .notEmpty().withMessage("Question text is required"),

  body("options")
    .isArray({ min: 2, max: 6 })
    .withMessage("options must be an array with 2–6 entries"),

  body("options.*")
    .isString().trim().notEmpty()
    .withMessage("Each option must be a non-empty string"),

  body("correctOptionIndex")
    .isInt({ min: 0 }).withMessage("correctOptionIndex must be a non-negative integer")
    .toInt(),
];

const lessonIdRule = [validMongoId("id")];

module.exports = {
  createCourseRules,
  updateCourseRules,
  courseIdRule,
  listCoursesRules,
  addLessonRules,
  updateLessonRules,
  addResourceRules,
  addQuizQuestionRules,
  lessonIdRule,
};
