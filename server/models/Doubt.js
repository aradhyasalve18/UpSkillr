const mongoose = require("mongoose");
const attachmentSchema = require("./schemas/attachment");

// One message inside a doubt thread (chat bubble).
const messageSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["learner", "instructor", "admin"], required: true },
    // Only meaningful for learners. The author is ALWAYS stored; masking happens on output.
    anonymous: { type: Boolean, default: false },
    text: { type: String, trim: true, maxlength: 4000, default: "" },
    attachments: { type: [attachmentSchema], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const doubtSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", default: null },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, trim: true, maxlength: 140, default: "" },
    status: { type: String, enum: ["open", "answered", "resolved"], default: "open" },
    messages: { type: [messageSchema], default: [] },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

doubtSchema.index({ course: 1, lastActivityAt: -1 });
doubtSchema.index({ student: 1 });

module.exports = mongoose.model("Doubt", doubtSchema);
