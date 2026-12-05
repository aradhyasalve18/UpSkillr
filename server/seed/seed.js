/**
 * Demo data for UpSkillr.   Usage:  npm run seed
 *
 * Creates demo instructors, a learner, an admin, 8 published courses with lectures,
 * a few reviews and two sample assignments. It only ever deletes records that belong to
 * the demo accounts (emails ending in @upskillr.dev), so real data is never touched.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const Enrollment = require("../models/Enrollment");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Doubt = require("../models/Doubt");
const data = require("./seedData.json");

const PASSWORD = process.env.SEED_PASSWORD || "Password@123";
const DOMAIN = "@upskillr.dev";

const slugEmail = (name) => name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/(^\.|\.$)/g, "") + DOMAIN;

const QUIZZES = {
  "c-01": [
    { question: "When should state live in a parent component?", options: ["Never", "When several children need to read or change it", "Only for forms", "Only when using Redux"], correctOptionIndex: 1 },
    { question: "What is the main goal of memoisation in React?", options: ["Make code shorter", "Skip work when inputs have not changed", "Replace useEffect", "Avoid writing tests"], correctOptionIndex: 1 },
  ],
  "c-02": [
    { question: "Which storage option is block storage attached to one EC2 instance?", options: ["S3", "EFS", "EBS", "Glacier"], correctOptionIndex: 2 },
    { question: "IAM least-privilege means…", options: ["Give admin to everyone", "Grant only the permissions a task needs", "Disable MFA", "Use one shared key"], correctOptionIndex: 1 },
  ],
  "c-03": [
    { question: "What should you do before modelling a dataset?", options: ["Train immediately", "Inspect, clean and question the data", "Drop all nulls", "Normalise everything"], correctOptionIndex: 1 },
    { question: "Which library is the standard for tabular data in Python?", options: ["NumPy only", "pandas", "Flask", "Pillow"], correctOptionIndex: 1 },
  ],
  "c-04": [
    { question: "A good design critique focuses on…", options: ["Personal taste", "Whether the design meets the user's goal", "Colour only", "Speed of delivery"], correctOptionIndex: 1 },
    { question: "A broken flow is best diagnosed by…", options: ["Guessing", "Walking the task end-to-end as the user", "Adding features", "Changing the palette"], correctOptionIndex: 1 },
  ],
  "c-05": [
    { question: "Which layout system is best for two-dimensional layouts?", options: ["Floats", "CSS Grid", "Tables", "Inline-block"], correctOptionIndex: 1 },
    { question: "Flexbox mainly distributes space along…", options: ["Both axes equally", "A single axis", "The z-axis", "Nothing"], correctOptionIndex: 1 },
  ],
  "c-06": [
    { question: "What is a Pod in Kubernetes?", options: ["A cluster", "The smallest deployable unit", "A load balancer", "A VM image"], correctOptionIndex: 1 },
    { question: "Which object keeps N replicas of a Pod running?", options: ["ConfigMap", "Deployment", "Namespace", "Secret"], correctOptionIndex: 1 },
  ],
  "c-07": [
    { question: "Where should API secrets be stored?", options: ["In the Git repo", "In environment variables / a secret manager", "In client-side code", "In comments"], correctOptionIndex: 1 },
    { question: "A JWT is best described as…", options: ["An encrypted database", "A signed token carrying claims", "A password hash", "A session cookie only"], correctOptionIndex: 1 },
  ],
  "c-08": [
    { question: "A good one-page brief starts with…", options: ["The solution", "The problem and who has it", "A roadmap", "A mock-up"], correctOptionIndex: 1 },
    { question: "Scope cuts are healthiest when…", options: ["Made silently", "Made explicitly with trade-offs", "Avoided", "Left to QA"], correctOptionIndex: 1 },
  ],
};

async function wipeDemo() {
  const demoUsers = await User.find({ email: new RegExp(`${DOMAIN.replace(".", "\\.")}$`) }).select("_id");
  const ids = demoUsers.map((u) => u._id);
  const courses = await Course.find({ instructor: { $in: ids } }).select("_id");
  const courseIds = courses.map((c) => c._id);
  await Promise.all([
    Lesson.deleteMany({ course: { $in: courseIds } }),
    Assignment.deleteMany({ course: { $in: courseIds } }),
    Submission.deleteMany({ course: { $in: courseIds } }),
    Doubt.deleteMany({ course: { $in: courseIds } }),
    Enrollment.deleteMany({ $or: [{ courseId: { $in: courseIds } }, { learnerId: { $in: ids } }] }),
  ]);
  await Course.deleteMany({ _id: { $in: courseIds } });
  await User.deleteMany({ _id: { $in: ids } });
}

async function run() {
  await connectDB();
  await wipeDemo();

  // ── Users ────────────────────────────────────────────────────────────
  await User.create({ name: "Platform Admin", email: `admin${DOMAIN}`, passwordHash: PASSWORD, role: "admin" });
  const demoLearner = await User.create({
    name: "Demo Learner",
    email: `learner${DOMAIN}`,
    passwordHash: PASSWORD,
    role: "learner",
    profile: { headline: "Computer Engineering student", education: [{ level: "B.Tech", field: "Computer Engineering", institution: "Demo Institute of Technology", status: "studying", startYear: 2024, endYear: 2028 }] },
  });

  const instructors = {};
  for (const i of data.INSTRUCTORS) {
    instructors[i.id] = await User.create({
      name: i.name,
      email: slugEmail(i.name),
      passwordHash: PASSWORD,
      role: "instructor",
      profile: {
        headline: i.title,
        bio: i.bio,
        experienceYears: 8,
        skills: [],
        education: [{ level: "B.E.", field: "Computer Engineering", institution: "University of Mumbai", status: "completed", startYear: 2012, endYear: 2016 }],
      },
    });
  }

  // ── Courses + lectures ───────────────────────────────────────────────
  const courseDocs = {};
  const lessonDocs = {};
  for (const c of data.COURSES) {
    const course = await Course.create({
      title: c.title, tagline: c.tagline, slug: c.slug, category: c.category, level: c.level,
      instructor: instructors[c.instructorId]._id, status: "published", duration: c.duration,
      lessonsCount: c.lessons.length, heroColor: c.heroColor, language: c.language,
      outcomes: c.outcomes, requirements: c.requirements,
      avgRating: c.rating, numRatings: c.ratingCount, learnersCount: c.learners,
    });
    courseDocs[c.id] = course;
    lessonDocs[c.id] = [];
    for (const l of c.lessons) {
      const isQuiz = l.type === "assessment";
      lessonDocs[c.id].push(
        await Lesson.create({
          course: course._id, order: l.order, title: l.title, type: l.type, duration: l.duration,
          content: isQuiz
            ? "Check your understanding of this module. You need at least half of the answers correct to pass; you can retake the quiz as often as you like."
            : `${l.title}. This lecture walks through the idea step by step with a worked example. Use the notes attached below, and post anything unclear in the Doubts tab.`,
          quiz: isQuiz ? QUIZZES[c.id] || [] : [],
        })
      );
    }
  }

  // ── Reviews (each review author is a small demo learner who finished the course) ──
  for (const r of data.REVIEWS) {
    const course = courseDocs[r.courseId];
    if (!course) continue;
    const reviewer = await User.create({ name: r.learnerName, email: slugEmail(r.learnerName) + "", passwordHash: PASSWORD, role: "learner" }).catch(() => null);
    if (!reviewer) continue;
    await Enrollment.create({
      learnerId: reviewer._id, courseId: course._id,
      completedLessonIds: lessonDocs[r.courseId].map((l) => l._id),
      completedAt: new Date(r.date), rating: r.rating, feedback: r.comment, enrolledAt: new Date(r.date),
    });
  }

  // ── Sample assignments + a demo learner part-way through React ───────
  const react = lessonDocs["c-01"];
  await Assignment.create({
    course: courseDocs["c-01"]._id, lesson: react[1]._id, title: "Refactor a component tree",
    kind: "assignment", dueInHours: 24, allowLate: true, maxPoints: 20,
    instructions: "Take the sample component provided in the lecture and split it into smaller components with clear props. Upload a screenshot of your component tree and a link to your repository.",
  });
  await Assignment.create({
    course: courseDocs["c-02"]._id, lesson: lessonDocs["c-02"][2]._id, title: "Snapshot and restore an EBS volume",
    kind: "project", dueInHours: 48, allowLate: false, maxPoints: 10,
    instructions: "Create an EBS volume, take a snapshot and restore it to a new volume. Submit screenshots of each step.",
  });

  const now = Date.now();
  await Enrollment.create({
    learnerId: demoLearner._id, courseId: courseDocs["c-01"]._id,
    completedLessonIds: [react[0]._id, react[1]._id],
    lessonCompletions: [
      { lesson: react[0]._id, completedAt: new Date(now - 30 * 3600 * 1000) },
      { lesson: react[1]._id, completedAt: new Date(now - 2 * 3600 * 1000) },
    ],
  });

  console.log(`\nSeed complete.  Password for every demo account: ${PASSWORD}`);
  console.log(`  Admin       admin${DOMAIN}`);
  console.log(`  Learner     learner${DOMAIN}`);
  console.log(`  Instructor  ${slugEmail("Meera Kulkarni")}  (and ${data.INSTRUCTORS.length - 1} more)\n`);
  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error("Seed failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
