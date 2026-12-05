const Doubt = require("../models/Doubt");
const Lesson = require("../models/Lesson");
const httpError = require("../utils/httpError");
const { getCourseAccess } = require("../utils/access");
const { sanitizeAttachments } = require("../utils/attachments");
const { serializeDoubt } = require("../utils/doubtSerializer");
const { emitDoubt } = require("../config/socket");

const POPULATE = [
  { path: "messages.author", select: "name role" },
  { path: "lesson", select: "title" },
  { path: "course", select: "title slug" },
];

const loadDoubt = (id) => Doubt.findById(id).populate(POPULATE);

// GET /api/courses/:courseId/doubts?lessonId=&status=
// Every enrolled learner sees the shared doubt board (so common questions are answered once).
// Anonymous authors are masked unless the viewer is course staff or the author.
async function listDoubts(req, res, next) {
  try {
    const { isStaff } = await getCourseAccess(req.params.courseId, req.user);
    const filter = { course: req.params.courseId };
    if (req.query.lessonId) filter.lesson = req.query.lessonId;
    if (req.query.status) filter.status = req.query.status;

    const doubts = await Doubt.find(filter).sort({ lastActivityAt: -1 }).limit(100).populate(POPULATE);
    res.json({
      success: true,
      data: doubts.map((d) => serializeDoubt(d, { asStaff: isStaff, viewerId: req.user._id })),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/courses/:courseId/doubts   { text, lessonId?, attachments?, anonymous? }
async function createDoubt(req, res, next) {
  try {
    const { course, isStaff } = await getCourseAccess(req.params.courseId, req.user);
    if (isStaff) throw httpError(403, "Only learners can open a doubt");

    const text = String(req.body.text || "").trim();
    const attachments = sanitizeAttachments(req.body.attachments, 5);
    if (!text && attachments.length === 0) throw httpError(422, "Write your doubt or attach a file");

    let lessonId = null;
    if (req.body.lessonId) {
      const lesson = await Lesson.findOne({ _id: req.body.lessonId, course: course._id }).select("_id");
      if (!lesson) throw httpError(404, "Lecture not found in this course");
      lessonId = lesson._id;
    }

    const doubt = await Doubt.create({
      course: course._id,
      lesson: lessonId,
      student: req.user._id,
      title: (text || attachments[0].name).slice(0, 140),
      messages: [
        { author: req.user._id, role: "learner", anonymous: Boolean(req.body.anonymous), text, attachments },
      ],
    });

    const full = await loadDoubt(doubt._id);
    emitDoubt("doubt:new", full, req.user);
    res.status(201).json({
      success: true,
      data: serializeDoubt(full, { asStaff: false, viewerId: req.user._id }),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/doubts/:id/messages   { text, attachments?, anonymous? }
async function addMessage(req, res, next) {
  try {
    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) throw httpError(404, "Doubt not found");
    const { isStaff } = await getCourseAccess(doubt.course, req.user);

    const text = String(req.body.text || "").trim();
    const attachments = sanitizeAttachments(req.body.attachments, 5);
    if (!text && attachments.length === 0) throw httpError(422, "Write a reply or attach a file");
    if (doubt.messages.length >= 300) throw httpError(409, "This thread is full – please open a new doubt");

    doubt.messages.push({
      author: req.user._id,
      role: req.user.role,
      anonymous: !isStaff && Boolean(req.body.anonymous),
      text,
      attachments,
    });
    // Instructor reply → "answered"; a learner follow-up re-opens the thread.
    doubt.status = isStaff ? "answered" : "open";
    doubt.lastActivityAt = new Date();
    await doubt.save();

    const full = await loadDoubt(doubt._id);
    emitDoubt("doubt:message", full, req.user);
    res.status(201).json({
      success: true,
      data: serializeDoubt(full, { asStaff: isStaff, viewerId: req.user._id }),
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/doubts/:id/status   { status: "resolved" | "open" }
async function setStatus(req, res, next) {
  try {
    const doubt = await Doubt.findById(req.params.id);
    if (!doubt) throw httpError(404, "Doubt not found");
    const { isStaff } = await getCourseAccess(doubt.course, req.user);
    const isOwner = doubt.student.toString() === req.user._id.toString();
    if (!isStaff && !isOwner) throw httpError(403, "Only the author or the instructor can change this");

    const next_ = req.body.status;
    if (!["resolved", "open"].includes(next_)) throw httpError(422, "status must be resolved or open");
    doubt.status = next_;
    await doubt.save();

    const full = await loadDoubt(doubt._id);
    emitDoubt("doubt:status", full, req.user);
    res.json({ success: true, data: serializeDoubt(full, { asStaff: isStaff, viewerId: req.user._id }) });
  } catch (err) {
    next(err);
  }
}

module.exports = { listDoubts, createDoubt, addMessage, setStatus, POPULATE };
