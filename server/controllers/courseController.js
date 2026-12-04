const mongoose = require("mongoose");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");

// ─── Internal helpers ──────────────────────────────────────────────────────

/** Build a URL-safe slug from any string. */
const slugify = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/**
 * Return a slug that doesn't collide with any existing Course document.*/
async function uniqueSlug(base, excludeId = null) {
  let candidate = base;
  let suffix = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Course.findOne(query).select("_id").lean();
    if (!exists) return candidate;
    candidate = `${base}-${++suffix}`;
  }
}

/** Shared ownership guard used by update / publish / delete. */
function isOwnerOrAdmin(course, user) {
  return (
    course.instructor.toString() === user._id.toString() ||
    user.role === "admin"
  );
}

// ─── GET /api/courses ──────────────────────────────────────────────────────
// Public. Query params validated by listCoursesRules (page, limit, level,
// search already sanitized/escaped — no raw RegExp injection possible).
exports.getCourses = async (req, res, next) => {
  try {
    const { category, level, search, page = 1, limit = 12 } = req.query;

    const filter = { status: "published" };
    if (category) filter.category = category;
    if (level) filter.level = level;

    // search is already .escape()'d by express-validator — safe to use in RegExp
    if (search) {
      // Re-unescape HTML entities that escape() adds, then use as a plain
      // literal (no special regex chars) for a safe prefix/contains search.
      const safe = search.replace(/&amp;/g, "&").replace(/&quot;/g, '"');
      const re = new RegExp(safe.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: re }, { tagline: re }];
    }

    const skip = (page - 1) * limit;

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate("instructor", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Course.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        courses,
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/courses/mine ─────────────────────────────────────────────────
// Instructor only. Returns all courses (draft + published) by logged-in user.
// Declared BEFORE /:slug route in courseRoutes.js to avoid slug collision.
exports.getMyCourses = async (req, res, next) => {
  try {
    const courses = await Course.find({ instructor: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: courses });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/courses/:slug ────────────────────────────────────────────────
// Public. Returns course detail + ordered lessons.
// Quiz correct answers are stripped for non-instructor callers.
exports.getCourseBySlug = async (req, res, next) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug })
      .populate("instructor", "name")
      .populate({
        path: "lessons",
        options: { sort: { order: 1 } },
        select: "-quiz.correctOptionIndex", // answers hidden by default
      })
      .lean();

    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    // Draft visibility: only the owning instructor may preview a draft
    if (course.status === "draft") {
      const userId = req.user?._id?.toString();
      const instructorId =
        course.instructor?._id?.toString() ?? course.instructor?.toString();
      if (!userId || userId !== instructorId) {
        return res.status(404).json({ success: false, message: "Course not found" });
      }

      // Give the instructor back their quiz answers in draft mode
      const fullCourse = await Course.findOne({ slug: req.params.slug })
        .populate("instructor", "name")
        .populate({ path: "lessons", options: { sort: { order: 1 } } })
        .lean();
      return res.json({ success: true, data: fullCourse });
    }

    res.json({ success: true, data: course });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/courses ─────────────────────────────────────────────────────
// Instructor only. Creates a new draft course.
exports.createCourse = async (req, res, next) => {
  try {
    const {
      title,
      tagline,
      category,
      level,
      outcomes,
      requirements,
      heroColor,
      language,
    } = req.body;

    const baseSlug = slugify(title);
    const slug = await uniqueSlug(baseSlug);

    const course = await Course.create({
      title: title.trim(),
      tagline: tagline.trim(),
      slug,
      category: category.trim(),
      level: level || "Beginner",
      instructor: req.user._id,
      status: "draft",
      outcomes: Array.isArray(outcomes) ? outcomes.map((o) => o.trim()).filter(Boolean) : [],
      requirements: Array.isArray(requirements)
        ? requirements.map((r) => r.trim()).filter(Boolean)
        : [],
      heroColor: heroColor || "#2B3A67",
      language: language || "English",
    });

    res.status(201).json({ success: true, data: course });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ success: false, message: "A course with that title already exists" });
    }
    next(err);
  }
};

// ─── PUT /api/courses/:id ──────────────────────────────────────────────────
// Instructor only — own course only.
// Updates editable metadata; status changes go through /publish only.
exports.updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    if (!isOwnerOrAdmin(course, req.user)) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorised to edit this course" });
    }

    const EDITABLE = [
      "title", "tagline", "category", "level",
      "outcomes", "requirements", "heroColor", "language", "duration",
    ];

    EDITABLE.forEach((field) => {
      if (req.body[field] !== undefined) course[field] = req.body[field];
    });

    // Re-slug only if the title actually changed
    if (req.body.title && req.body.title.trim() !== course.title) {
      course.slug = await uniqueSlug(slugify(req.body.title), course._id);
    }

    const updated = await course.save();
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/courses/:id/publish ───────────────────────────────────────
// Instructor only — own course only.
// Toggles draft ↔ published. Enforces ≥1 lesson rule before publishing (AC-02).
exports.publishCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    if (!isOwnerOrAdmin(course, req.user)) {
      return res.status(403).json({ success: false, message: "Not authorised" });
    }

    if (course.status === "draft") {
      const lessonCount = await Lesson.countDocuments({ course: course._id });
      if (lessonCount === 0) {
        return res.status(400).json({
          success: false,
          message: "Add at least one lesson before publishing",
        });
      }
      course.status = "published";
    } else {
      course.status = "draft";
    }

    const updated = await course.save();
    res.json({ success: true, data: { status: updated.status, course: updated } });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/courses/:id ───────────────────────────────────────────────
// Instructor only — own course only.
// Hard delete — cascades to remove all associated Lesson documents.
exports.deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    if (!isOwnerOrAdmin(course, req.user)) {
      return res.status(403).json({ success: false, message: "Not authorised" });
    }

    await Lesson.deleteMany({ course: course._id });
    await course.deleteOne();

    res.json({ success: true, data: { message: "Course and its lessons deleted" } });
  } catch (err) {
    next(err);
  }
};
