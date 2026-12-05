const mongoose = require("mongoose");
const attachmentSchema = require("./schemas/attachment");

const linkSchema = new mongoose.Schema({ title: String, url: String }, { _id: false });

const assignmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    kind: { type: String, enum: ["assignment", "quiz", "project", "reading"], default: "assignment" },
    instructions: { type: String, trim: true, maxlength: 6000, default: "" },
    // Instructor-shared material (question paper, template, dataset ...)
    attachments: { type: [attachmentSchema], default: [] },
    links: { type: [linkSchema], default: [] },
    // Deadline is relative to the moment the learner completes the lecture. 0 = no deadline.
    dueInHours: { type: Number, default: 24, min: 0, max: 720 },
    allowLate: { type: Boolean, default: true },
    maxPoints: { type: Number, default: 100, min: 1, max: 1000 },
  },
  { timestamps: true }
);

assignmentSchema.index({ lesson: 1 });

module.exports = mongoose.model("Assignment", assignmentSchema);
