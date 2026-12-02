const Lesson = require("../models/Lesson");
const Course = require("../models/Course");

// ─── Internal helpers ──────────────────────────────────────────────────────

/**
 * Recompute Course.lessonsCount from the actual Lesson collection.
 */
async function syncCourseStats(courseId) {
  const count = await Lesson.countDocuments({ course: courseId });
  await Course.findByIdAndUpdate(courseId, { lessonsCount: count });
}

/**
 * Verify the requesting user owns the course (or is admin).
 */
async function assertOwnership(courseId, user, res) {
  const course = await Course.findById(courseId).select("instructor").lean();
  if (!course) {
    res.status(404).json({ success: false, message: "Course not found" });
    return null;
  }
  if (
    course.instructor.toString() !== user._id.toString() &&
    user.role !== "admin"
  ) {
    res.status(403).json({ success: false, message: "Not authorised to modify this course" });
    return null;
  }
  return course;
}

// ─── GET /api/courses/:courseId/lessons ───────────────────────────────────
// Public for published courses; draft courses visible to owning instructor only.
// Quiz correct answers are hidden from non-instructor callers.
exports.getLessons = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId).select("instructor status").lean();
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    if (course.status === "draft") {
      const userId = req.user?._id?.toString();
      if (!userId || userId !== course.instructor.toString()) {
        return res.status(404).json({ success: false, message: "Course not found" });
      }
    }

    const isInstructor =
      req.user && req.user._id.toString() === course.instructor.toString();

    // Strip quiz answers for learners to prevent answer-peeking via the API
    const projection = isInstructor ? {} : { "quiz.correctOptionIndex": 0 };

    const lessons = await Lesson.find({ course: courseId }, projection)
      .sort({ order: 1 })
      .lean();

    res.json({ success: true, data: lessons });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/courses/:courseId/lessons ──────────────────────────────────
// Instructor only. Appends a new lesson at the next available order slot.
exports.addLesson = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await assertOwnership(courseId, req.user, res);
    if (!course) return;

    const { title, type, duration, content, videoUrl } = req.body;

    // Auto-increment: find the highest current order then add 1
    const last = await Lesson.findOne({ course: courseId })
      .sort({ order: -1 })
      .select("order")
      .lean();
    const order = last ? last.order + 1 : 1;

    const lesson = await Lesson.create({
      course: courseId,
      order,
      title: title.trim(),
      type: type || "video",
      duration: duration?.trim() || "—",
      content: content || "",
      videoUrl: videoUrl || "",
    });

    // Keep the cached count on Course in sync
    await syncCourseStats(courseId);

    res.status(201).json({ success: true, data: lesson });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/lessons/:id ─────────────────────────────────────────────────
// Instructor only — own course only. Updates editable lesson fields.
exports.updateLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    const course = await assertOwnership(lesson.course, req.user, res);
    if (!course) return;

    const EDITABLE = ["title", "type", "duration", "content", "videoUrl", "order"];
    EDITABLE.forEach((field) => {
      if (req.body[field] !== undefined) lesson[field] = req.body[field];
    });

    const updated = await lesson.save();
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/lessons/:id ──────────────────────────────────────────────
// Instructor only — own course only.
exports.deleteLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    const courseId = lesson.course;
    const course = await assertOwnership(courseId, req.user, res);
    if (!course) return;

    await lesson.deleteOne();
    await syncCourseStats(courseId);

    res.json({ success: true, data: { message: "Lesson deleted" } });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/lessons/:id/resources ────────────────────────────────────
// Instructor only. Appends a resource entry to lesson.resources[].
exports.addResource = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    const course = await assertOwnership(lesson.course, req.user, res);
    if (!course) return;

    const { title, type, url } = req.body;

    lesson.resources.push({
      title: title.trim(),
      type: type || "pdf",
      url: url || "",
    });

    await lesson.save();
    res.json({ success: true, data: lesson.resources });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /api/lessons/:id/quiz ─────────────────────────────────────────
// Instructor only. Appends a multiple-choice question to lesson.quiz[].
// correctOptionIndex validated by addQuizQuestionRules to be within options bounds.
exports.addQuizQuestion = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    const course = await assertOwnership(lesson.course, req.user, res);
    if (!course) return;

    const { question, options, correctOptionIndex } = req.body;

    // Guard: index must point to a valid slot in the provided options array
    if (correctOptionIndex >= options.length) {
      return res.status(422).json({
        success: false,
        errors: [{ field: "correctOptionIndex", message: "Index is out of range for the provided options" }],
      });
    }

    lesson.quiz.push({
      question: question.trim(),
      options: options.map((o) => o.trim()),
      correctOptionIndex,
    });

    await lesson.save();
    res.json({ success: true, data: lesson.quiz });
  } catch (err) {
    next(err);
  }
};
