const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");

// GET /api/admin/stats
async function getStats(_req, res, next) {
  try {
    const [
      totalUsers,
      roleCounts,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      enrollmentRatingAgg,
      courseRatingAgg,
      courses,
    ] = await Promise.all([
      User.countDocuments(),
      User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
      Course.countDocuments(),
      Course.countDocuments({ status: "published" }),
      Enrollment.countDocuments(),
      Enrollment.aggregate([
        { $match: { rating: { $ne: null } } },
        { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
      ]),
      Course.aggregate([
        { $match: { numRatings: { $gt: 0 } } },
        { $group: { _id: null, avg: { $avg: "$avgRating" }, count: { $sum: 1 } } },
      ]),
      Course.find()
        .select("title slug category status avgRating numRatings learnersCount instructor createdAt")
        .populate("instructor", "name")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const roleMap = roleCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    let avgRating = 0;
    if (enrollmentRatingAgg.length > 0 && enrollmentRatingAgg[0].avg != null) {
      avgRating = Number(enrollmentRatingAgg[0].avg.toFixed(2));
    } else if (courseRatingAgg.length > 0 && courseRatingAgg[0].avg != null) {
      avgRating = Number(courseRatingAgg[0].avg.toFixed(2));
    }

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        learnersCount: roleMap.learner || 0,
        instructorsCount: roleMap.instructor || 0,
        adminsCount: roleMap.admin || 0,
        totalCourses,
        publishedCourses,
        draftCourses: totalCourses - publishedCourses,
        totalEnrollments,
        avgRating,
        courses,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/activity
async function getActivity(_req, res, next) {
  try {
    const [recentCourses, recentEnrollments, recentUsers] = await Promise.all([
      Course.find()
        .populate("instructor", "name")
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean(),
      Enrollment.find()
        .populate("learnerId", "name")
        .populate("courseId", "title")
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean(),
      User.find()
        .select("name role createdAt")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const events = [];

    for (const course of recentCourses) {
      const actor = course.instructor?.name || "Instructor";
      const createdSameAsUpdated =
        course.createdAt &&
        course.updatedAt &&
        Math.abs(new Date(course.updatedAt) - new Date(course.createdAt)) < 1000;

      let action = "updated";
      if (course.status === "published") {
        action = "published";
      } else if (createdSameAsUpdated) {
        action = "created draft";
      }

      events.push({
        id: `course-${course._id}`,
        type: "course",
        actor,
        action,
        target: course.title,
        timestamp: course.updatedAt || course.createdAt,
      });
    }

    for (const enrollment of recentEnrollments) {
      const actor = enrollment.learnerId?.name || "Learner";
      const target = enrollment.courseId?.title || "a course";

      if (enrollment.rating != null) {
        events.push({
          id: `review-${enrollment._id}`,
          type: "review",
          actor,
          action: `rated (${enrollment.rating}/5)`,
          target,
          timestamp: enrollment.updatedAt || enrollment.enrolledAt,
        });
      } else if (enrollment.completedAt) {
        events.push({
          id: `complete-${enrollment._id}`,
          type: "completion",
          actor,
          action: "completed",
          target,
          timestamp: enrollment.completedAt,
        });
      } else {
        events.push({
          id: `enroll-${enrollment._id}`,
          type: "enrollment",
          actor,
          action: "enrolled in",
          target,
          timestamp: enrollment.enrolledAt || enrollment.createdAt,
        });
      }
    }

    for (const user of recentUsers) {
      events.push({
        id: `user-${user._id}`,
        type: "user",
        actor: user.name,
        action: `joined as ${user.role}`,
        target: "UpSkillr",
        timestamp: user.createdAt,
      });
    }

    events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return res.status(200).json({
      success: true,
      data: events.slice(0, 15),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getStats, getActivity };
