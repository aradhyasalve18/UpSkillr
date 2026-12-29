const Lesson = require("../models/Lesson");
const Course = require("../models/Course");
const { hasContentAccess } = require("../utils/access");
const { sanitizeResources } = require("../utils/attachments");

// ─── Internal helpers ──────────────────────────────────────────────────────

/**
 * Recompute Course.lessonsCount from the actual Lesson collection.
 */
/** Keep only well-formed multiple-choice questions (2–6 options, valid correct index). */
function sanitizeQuiz(list) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 50)
    .map((q) => {
      const options = Array.isArray(q?.options) ? q.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 6) : [];
      const idx = Number(q?.correctOptionIndex);
      const question = String(q?.question || "").trim().slice(0, 500);
      if (!question || options.length < 2 || !Number.isInteger(idx) || idx < 0 || idx >= options.length) return null;
      return { question, options, correctOptionIndex: idx };
    })
    .filter(Boolean);
}

/** "1h 10m" / "24m" → minutes */
function minutesOf(str) {
  const h = /(\d+)\s*h/i.exec(str || "");
  const m = /(\d+)\s*m/i.exec(str || "");
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
}

async function syncCourseStats(courseId) {
  const lessons = await Lesson.find({ course: courseId }).select("duration").lean();
  const total = lessons.reduce((sum, l) => sum + minutesOf(l.duration), 0);
  const duration = total ? (total >= 60 ? `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m` : `${total}m`) : "—";
  await Course.findByIdAndUpdate(courseId, { lessonsCount: lessons.length, duration });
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

    let lessons = await Lesson.find({ course: courseId }, projection)
      .sort({ order: 1 })
      .lean();

    // Video, notes and descriptions are for enrolled learners and staff only.
    const access = await hasContentAccess({ _id: courseId, instructor: course.instructor }, req.user);
    if (!access || !access.allowed) {
      lessons = lessons.map((l) => ({ _id: l._id, order: l.order, title: l.title, type: l.type, duration: l.duration }));
    }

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

    const { title, type, duration, content, videoUrl, videoPublicId, resources } = req.body;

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
      videoPublicId: videoPublicId || "",
      resources: sanitizeResources(resources),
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

    const EDITABLE = ["title", "type", "duration", "content", "videoUrl", "videoPublicId", "order"];
    EDITABLE.forEach((field) => {
      if (req.body[field] !== undefined) lesson[field] = req.body[field];
    });
    // Instructors can add / remove / replace notes at any time.
    if (req.body.resources !== undefined) lesson.resources = sanitizeResources(req.body.resources);
    // …and rewrite the quiz (edit / delete questions).
    if (req.body.quiz !== undefined) lesson.quiz = sanitizeQuiz(req.body.quiz);

    const updated = await lesson.save();
    await syncCourseStats(lesson.course); // duration may have changed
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

    const [clean] = sanitizeResources([req.body]);
    if (!clean) {
      return res.status(422).json({ success: false, errors: [{ field: "url", message: "A valid file or link is required" }] });
    }
    lesson.resources.push(clean);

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

// ─── POST /api/lessons/:id/quiz/grade ─────────────────────────────────────
// Learner-facing grading. Correct answers never leave the server; learners only get a score.
exports.gradeQuiz = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" });

    const course = await Course.findById(lesson.course).select("instructor").lean();
    const access = await hasContentAccess({ _id: lesson.course, instructor: course?.instructor }, req.user);
    if (!access || !access.allowed) {
      return res.status(403).json({ success: false, message: "Enrol in this course to take the assessment" });
    }

    const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
    const total = lesson.quiz.length;
    const score = lesson.quiz.reduce((sum, q, i) => sum + (Number(answers[i]) === q.correctOptionIndex ? 1 : 0), 0);
    res.json({ success: true, data: { score, total, passed: total > 0 && score / total >= 0.5 } });
  } catch (err) {
    next(err);
  }
};
