const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Lesson = require("../models/Lesson");
const Course = require("../models/Course");
const httpError = require("../utils/httpError");
const { getCourseAccess } = require("../utils/access");
const { sanitizeAttachments, sanitizeLinks } = require("../utils/attachments");

const HOUR = 3600 * 1000;

/** completedAt of a lecture for this enrollment (null if not completed yet). */
function completionTime(enrollment, lessonId) {
  const id = String(lessonId);
  const hit = (enrollment.lessonCompletions || []).find((c) => String(c.lesson) === id);
  if (hit) return hit.completedAt;
  // Legacy enrolments completed before timestamps existed.
  const done = enrollment.completedLessonIds.some((l) => String(l) === id);
  return done ? enrollment.updatedAt : null;
}

function windowFor(assignment, completedAt) {
  if (!completedAt) return { unlocked: false, deadlineAt: null };
  const deadlineAt = assignment.dueInHours > 0 ? new Date(new Date(completedAt).getTime() + assignment.dueInHours * HOUR) : null;
  return { unlocked: true, deadlineAt };
}

async function ownedAssignment(id, user) {
  const assignment = await Assignment.findById(id);
  if (!assignment) throw httpError(404, "Assignment not found");
  const { isStaff } = await getCourseAccess(assignment.course, user);
  if (!isStaff) throw httpError(403, "Not authorised");
  return assignment;
}

function pickFields(body) {
  const out = {};
  if (body.title !== undefined) out.title = String(body.title).trim().slice(0, 150);
  if (body.kind !== undefined && ["assignment", "quiz", "project", "reading"].includes(body.kind)) out.kind = body.kind;
  if (body.instructions !== undefined) out.instructions = String(body.instructions).slice(0, 6000);
  if (body.attachments !== undefined) out.attachments = sanitizeAttachments(body.attachments, 10);
  if (body.links !== undefined) out.links = sanitizeLinks(body.links, 10);
  if (body.dueInHours !== undefined) out.dueInHours = Math.min(720, Math.max(0, Number(body.dueInHours) || 0));
  if (body.allowLate !== undefined) out.allowLate = Boolean(body.allowLate);
  if (body.maxPoints !== undefined) out.maxPoints = Math.min(1000, Math.max(1, Number(body.maxPoints) || 100));
  return out;
}

// GET /api/courses/:courseId/assignments
async function listForCourse(req, res, next) {
  try {
    const { isStaff, enrollment } = await getCourseAccess(req.params.courseId, req.user);
    const assignments = await Assignment.find({ course: req.params.courseId }).sort({ createdAt: 1 }).lean();

    if (isStaff) {
      const counts = await Submission.aggregate([
        { $match: { course: assignments[0]?.course || null } },
        { $group: { _id: "$assignment", total: { $sum: 1 }, graded: { $sum: { $cond: [{ $eq: ["$status", "graded"] }, 1, 0] } } } },
      ]);
      const map = Object.fromEntries(counts.map((c) => [String(c._id), c]));
      return res.json({
        success: true,
        data: assignments.map((a) => ({ ...a, submissionCount: map[String(a._id)]?.total || 0, gradedCount: map[String(a._id)]?.graded || 0 })),
      });
    }

    const mine = await Submission.find({ course: req.params.courseId, student: req.user._id }).lean();
    const byAssignment = Object.fromEntries(mine.map((s) => [String(s.assignment), s]));
    res.json({
      success: true,
      data: assignments.map((a) => ({
        ...a,
        ...windowFor(a, completionTime(enrollment, a.lesson)),
        submission: byAssignment[String(a._id)] || null,
      })),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/lessons/:lessonId/assignments
async function createAssignment(req, res, next) {
  try {
    const lesson = await Lesson.findById(req.params.lessonId).select("course");
    if (!lesson) throw httpError(404, "Lecture not found");
    const { isStaff } = await getCourseAccess(lesson.course, req.user);
    if (!isStaff) throw httpError(403, "Not authorised");

    const fields = pickFields(req.body);
    if (!fields.title) throw httpError(422, "Title is required");
    const assignment = await Assignment.create({ ...fields, course: lesson.course, lesson: lesson._id });
    res.status(201).json({ success: true, data: assignment });
  } catch (err) {
    next(err);
  }
}

// PUT /api/assignments/:id   (instructors can edit at any time)
async function updateAssignment(req, res, next) {
  try {
    const assignment = await ownedAssignment(req.params.id, req.user);
    Object.assign(assignment, pickFields(req.body));
    if (!assignment.title) throw httpError(422, "Title is required");
    await assignment.save();
    res.json({ success: true, data: assignment });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/assignments/:id
async function deleteAssignment(req, res, next) {
  try {
    const assignment = await ownedAssignment(req.params.id, req.user);
    await Submission.deleteMany({ assignment: assignment._id });
    await assignment.deleteOne();
    res.json({ success: true, data: { message: "Assignment deleted" } });
  } catch (err) {
    next(err);
  }
}

// PUT /api/assignments/:id/submission   { files, links, note }   (learner)
async function submit(req, res, next) {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) throw httpError(404, "Assignment not found");
    const { isStaff, enrollment } = await getCourseAccess(assignment.course, req.user);
    if (isStaff) throw httpError(403, "Only learners can submit");

    const { unlocked, deadlineAt } = windowFor(assignment, completionTime(enrollment, assignment.lesson));
    if (!unlocked) throw httpError(403, "Complete the lecture to unlock this submission");

    const now = new Date();
    const late = Boolean(deadlineAt && now > deadlineAt);
    if (late && !assignment.allowLate) throw httpError(403, "The deadline for this submission has passed");

    const files = sanitizeAttachments(req.body.files, 10);
    const links = sanitizeLinks(req.body.links, 10);
    const note = String(req.body.note || "").trim().slice(0, 2000);
    if (!files.length && !links.length && !note) throw httpError(422, "Attach a file, add a link or write a note");

    const existing = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
    if (existing && existing.status === "graded") throw httpError(409, "This submission has already been graded");

    const submission = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: req.user._id },
      { $set: { course: assignment.course, lesson: assignment.lesson, files, links, note, submittedAt: now, late, status: "submitted" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(existing ? 200 : 201).json({ success: true, data: submission });
  } catch (err) {
    next(err);
  }
}

// GET /api/assignments/:id/submissions   (staff)
async function listSubmissions(req, res, next) {
  try {
    const assignment = await ownedAssignment(req.params.id, req.user);
    const submissions = await Submission.find({ assignment: assignment._id })
      .populate("student", "name email profile.headline profile.avatarUrl")
      .sort({ submittedAt: -1 })
      .lean();
    res.json({ success: true, data: { assignment, submissions } });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/submissions/:id/grade   { grade, feedback }   (staff)
async function grade(req, res, next) {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) throw httpError(404, "Submission not found");
    const assignment = await ownedAssignment(submission.assignment, req.user);

    const value = Number(req.body.grade);
    if (!Number.isFinite(value) || value < 0 || value > assignment.maxPoints) {
      throw httpError(422, `Grade must be between 0 and ${assignment.maxPoints}`);
    }
    submission.grade = value;
    submission.feedback = String(req.body.feedback || "").trim().slice(0, 2000);
    submission.status = "graded";
    submission.gradedAt = new Date();
    await submission.save();
    res.json({ success: true, data: submission });
  } catch (err) {
    next(err);
  }
}

module.exports = { listForCourse, createAssignment, updateAssignment, deleteAssignment, submit, listSubmissions, grade };
