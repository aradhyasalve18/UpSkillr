const mongoose = require("mongoose");
const attachmentSchema = require("./schemas/attachment");

const linkSchema = new mongoose.Schema({ title: String, url: String }, { _id: false });

const submissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    files: { type: [attachmentSchema], default: [] },
    links: { type: [linkSchema], default: [] },
    note: { type: String, trim: true, maxlength: 2000, default: "" },
    submittedAt: { type: Date, default: Date.now },
    late: { type: Boolean, default: false },
    status: { type: String, enum: ["submitted", "graded"], default: "submitted" },
    grade: { type: Number, min: 0, default: null },
    feedback: { type: String, trim: true, maxlength: 2000, default: "" },
    gradedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One submission per learner per assignment (re-submitting replaces it).
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("Submission", submissionSchema);
