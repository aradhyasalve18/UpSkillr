const mongoose = require("mongoose");

// Embedded sub-schema for downloadable / linked resources
const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    
    type: {
      type: String,
      enum: ["pdf", "link", "csv"],
      default: "pdf",
    },
    url: { type: String, trim: true },
  },
  { _id: false }
);

// Embedded sub-schema for multiple-choice quiz questions
const quizQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    options: {
      type: [String],
      validate: {
        validator: (arr) => arr.length >= 2,
        message: "A question must have at least 2 answer options",
      },
    },
    // Zero-based index into options[]
    correctOptionIndex: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const lessonSchema = new mongoose.Schema(
  {
    // Parent course — every lesson belongs to exactly one course
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    // 1-based display order within the course (instructors can reorder)
    order: {
      type: Number,
      required: true,
      min: 1,
    },

    title: {
      type: String,
      required: [true, "Lesson title is required"],
      trim: true,
      maxlength: [150, "Lesson title cannot exceed 150 characters"],
    },

    
    type: {
      type: String,
      enum: ["video", "assessment"],
      default: "video",
    },

    // Human-readable duration string, e.g. "24m" or "1h 10m"
    duration: {
      type: String,
      default: "—",
    },

    // Rich-text / markdown body for text-based lessons or video transcripts
    content: {
      type: String,
      default: "",
    },

    
    videoUrl: {
      type: String,
      trim: true,
      default: "",
    },

    // Downloadable / linked resources attached to this lesson
    resources: {
      type: [resourceSchema],
      default: [],
    },

    // Quiz questions — only relevant when type === "assessment"
    quiz: {
      type: [quizQuestionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index keeps lessons for a course ordered and prevents duplicate order values
lessonSchema.index({ course: 1, order: 1 }, { unique: true });

module.exports = mongoose.model("Lesson", lessonSchema);
