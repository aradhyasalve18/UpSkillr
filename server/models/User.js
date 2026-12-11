const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const educationSchema = new mongoose.Schema({
  level: { type: String, trim: true, maxlength: 80 }, // e.g. "B.Tech", "M.Sc", "High school"
  field: { type: String, trim: true, maxlength: 120 }, // e.g. "Computer Engineering"
  institution: { type: String, trim: true, maxlength: 160 },
  status: { type: String, enum: ["studying", "completed"], default: "studying" },
  startYear: { type: Number, min: 1950, max: 2100 },
  endYear: { type: Number, min: 1950, max: 2100 },
});

const certificateSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 160, required: true },
  issuer: { type: String, trim: true, maxlength: 160 },
  issuedOn: { type: String, trim: true, maxlength: 20 }, // yyyy-mm
  credentialUrl: { type: String, trim: true, maxlength: 500 },
  fileUrl: { type: String, trim: true, maxlength: 1000 }, // Cloudinary URL of the scanned certificate
  filePublicId: { type: String, trim: true, maxlength: 300 },
});

const profileSchema = new mongoose.Schema(
  {
    headline: { type: String, trim: true, maxlength: 120, default: "" },
    bio: { type: String, trim: true, maxlength: 1200, default: "" },
    location: { type: String, trim: true, maxlength: 80, default: "" },
    avatarUrl: { type: String, trim: true, maxlength: 1000, default: "" },
    education: { type: [educationSchema], default: [] },
    skills: { type: [{ type: String, trim: true, maxlength: 40 }], default: [] },
    experienceYears: { type: Number, min: 0, max: 60, default: null },
    links: {
      linkedin: { type: String, trim: true, maxlength: 300, default: "" },
      github: { type: String, trim: true, maxlength: 300, default: "" },
      website: { type: String, trim: true, maxlength: 300, default: "" },
    },
    certificates: { type: [certificateSchema], default: [] }, // instructors
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    passwordHash: {
      type: String,
      required: [true, "Password is required"],
      select: false,
    },
    role: {
      type: String,
      enum: ["learner", "instructor", "admin"],
      default: "learner",
    },
    profile: { type: profileSchema, default: () => ({}) },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("passwordHash")) return next();
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

/** A profile counts as complete once it has a headline and at least one education entry. */
userSchema.methods.isProfileComplete = function isProfileComplete() {
  const p = this.profile || {};
  return Boolean(p.headline && p.education && p.education.length > 0);
};

/** Compare a plaintext password against the stored bcrypt hash. */
userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.passwordHash);
};

module.exports = mongoose.model("User", userSchema);
