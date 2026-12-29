const mongoose = require("mongoose");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const httpError = require("./httpError");

/**
 * Resolve what the current user may do inside a course.
 *   staff   → owning instructor or admin (can see real identities, reply, grade)
 *   learner → must be enrolled
 * Throws an HTTP error otherwise.
 */
async function getCourseAccess(courseId, user) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) throw httpError(400, "Invalid course id");
  const course = await Course.findById(courseId).select("title slug instructor status");
  if (!course) throw httpError(404, "Course not found");

  const isOwner = course.instructor.toString() === user._id.toString();
  if (isOwner || user.role === "admin") return { course, isStaff: true, enrollment: null };

  if (user.role !== "learner") throw httpError(403, "You do not have access to this course");

  const enrollment = await Enrollment.findOne({ learnerId: user._id, courseId });
  if (!enrollment) throw httpError(403, "Enrol in this course to use this feature");
  return { course, isStaff: false, enrollment };
}

/** Staff (owner/admin) or an enrolled learner may see lecture videos, notes and quizzes. */
async function hasContentAccess(course, user) {
  if (!user) return false;
  const instructorId = String(course.instructor?._id || course.instructor);
  if (user.role === "admin" || String(user._id) === instructorId) return { staff: true, allowed: true };
  const enrolled = await Enrollment.exists({ learnerId: user._id, courseId: course._id });
  return { staff: false, allowed: Boolean(enrolled) };
}

module.exports = { getCourseAccess, hasContentAccess };
