const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      maxlength: [120, "Title cannot exceed 120 characters"],
    },

    // Short one-liner shown on cards & catalog (mirrors "tagline" in front-end mockData)
    tagline: {
      type: String,
      required: [true, "A short tagline is required"],
      trim: true,
      maxlength: [200, "Tagline cannot exceed 200 characters"],
    },

    // URL-safe slug derived from title at creation time; must be unique
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },

    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },

    duration: {
      type: String,
      default: "—",
    },

    lessonsCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    heroColor: {
      type: String,
      default: "#2B3A67",
    },

    // Cover image uploaded by the instructor (Cloudinary). Optional – when empty the
    // UI falls back to a generated gradient using heroColor.
    coverImage: { type: String, trim: true, default: "" },
    coverPublicId: { type: String, trim: true, default: "" },

    language: {
      type: String,
      default: "English",
    },

    // What the learner will be able to do after completing the course
    outcomes: [{ type: String, trim: true }],

    // Prerequisites learners should have before enrolling
    requirements: [{ type: String, trim: true }],

    // Rolling average rating (updated by enrollmentController on review submit)
    avgRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // Total number of submitted ratings (used to recalculate avgRating)
    numRatings: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Total enrolled learners count — cached here to avoid a full Enrollment scan
    learnersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true, // adds createdAt / updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: expose lessons as a sub-collection (populated on demand)
courseSchema.virtual("lessons", {
  ref: "Lesson",
  localField: "_id",
  foreignField: "course",
  options: { sort: { order: 1 } },
});

// Index for catalog search / filter (slug index is implicit via unique:true above)
courseSchema.index({ status: 1, category: 1 });
courseSchema.index({ instructor: 1 });

module.exports = mongoose.model("Course", courseSchema);
