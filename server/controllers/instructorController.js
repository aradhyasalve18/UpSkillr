const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Doubt = require("../models/Doubt");
const Submission = require("../models/Submission");
const { serializeDoubt } = require("../utils/doubtSerializer");
const { POPULATE } = require("./doubtController");

const teachingFilter = (user) => (user.role === "admin" ? {} : { instructor: user._id });

async function myCourseIds(user) {
  const courses = await Course.find(teachingFilter(user)).select("_id title slug lessonsCount avgRating numRatings status").lean();
  return { courses, ids: courses.map((c) => c._id) };
}

// GET /api/instructor/overview
async function overview(req, res, next) {
  try {
    const { courses, ids } = await myCourseIds(req.user);
    const [learners, openDoubts, pendingSubmissions] = await Promise.all([
      Enrollment.countDocuments({ courseId: { $in: ids } }),
      Doubt.countDocuments({ course: { $in: ids }, status: "open" }),
      Submission.countDocuments({ course: { $in: ids }, status: "submitted" }),
    ]);
    const rated = courses.filter((c) => c.numRatings > 0);
    const avgRating = rated.length ? rated.reduce((s, c) => s + c.avgRating, 0) / rated.length : 0;
    res.json({
      success: true,
      data: {
        courses: courses.length,
        published: courses.filter((c) => c.status === "published").length,
        learners,
        avgRating: Number(avgRating.toFixed(2)),
        openDoubts,
        pendingSubmissions,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/instructor/students
async function students(req, res, next) {
  try {
    const { ids } = await myCourseIds(req.user);
    const enrollments = await Enrollment.find({ courseId: { $in: ids } })
      .populate("learnerId", "name email profile.headline profile.avatarUrl")
      .populate("courseId", "title slug lessonsCount")
      .sort({ enrolledAt: -1 })
      .limit(500)
      .lean();
    res.json({
      success: true,
      data: enrollments.map((e) => {
        const total = e.courseId?.lessonsCount || 0;
        const done = e.completedLessonIds.length;
        return {
          _id: e._id,
          learner: e.learnerId,
          course: e.courseId,
          enrolledAt: e.enrolledAt,
          completedLessons: done,
          totalLessons: total,
          percent: total ? Math.min(100, Math.round((done / total) * 100)) : 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/instructor/doubts?status=&courseId=  – live inbox across every course taught.
// Instructors always see the real identity of the sender (anonymous flag is kept as a badge).
async function doubts(req, res, next) {
  try {
    const { ids } = await myCourseIds(req.user);
    const filter = { course: { $in: ids } };
    if (req.query.courseId) filter.course = ids.find((i) => String(i) === req.query.courseId) || null;
    if (req.query.status) filter.status = req.query.status;
    const list = await Doubt.find(filter).sort({ lastActivityAt: -1 }).limit(200).populate(POPULATE);
    res.json({ success: true, data: list.map((d) => serializeDoubt(d, { asStaff: true, viewerId: req.user._id })) });
  } catch (err) {
    next(err);
  }
}

// GET /api/instructor/submissions?status=submitted|graded
async function submissions(req, res, next) {
  try {
    const { ids } = await myCourseIds(req.user);
    const filter = { course: { $in: ids } };
    if (req.query.status) filter.status = req.query.status;
    const list = await Submission.find(filter)
      .populate("student", "name email profile.avatarUrl")
      .populate("assignment", "title maxPoints dueInHours kind")
      .populate("course", "title slug")
      .populate("lesson", "title")
      .sort({ submittedAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
}

module.exports = { overview, students, doubts, submissions };
