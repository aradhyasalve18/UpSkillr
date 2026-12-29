const jwt = require("jsonwebtoken");
const User = require("../models/User");

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign(
    { id: user._id, role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function sanitizeUser(user) {
  const profile = user.profile && user.profile.toObject ? user.profile.toObject() : user.profile || {};
  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profile,
    profileComplete: user.isProfileComplete(),
    createdAt: user.createdAt,
  };
}

const text = (v, max) => String(v ?? "").trim().slice(0, max);
const httpUrl = (v) => (/^https?:\/\/\S+$/i.test(String(v || "").trim()) ? String(v).trim().slice(0, 300) : "");
const cloudUrl = (v) => (String(v || "").startsWith("https://res.cloudinary.com/") ? String(v).slice(0, 1000) : "");
const year = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1950 && n <= 2100 ? n : undefined;
};

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Self-registration as admin is not permitted",
        status: 403,
      });
    }

    const assignedRole = role === "instructor" ? "instructor" : "learner";
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail }).select("_id").lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
        status: 409,
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: password,
      role: assignedRole,
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
        status: 401,
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
        status: 401,
      });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me
async function me(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

// PUT /api/auth/profile  – update name + profile details (education, skills, certificates ...)
async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    const body = req.body || {};
    const input = body.profile || {};

    if (body.name !== undefined) {
      const name = text(body.name, 80);
      if (!name) return res.status(422).json({ success: false, errors: [{ field: "name", message: "Name cannot be empty" }] });
      user.name = name;
    }

    const current = user.profile && user.profile.toObject ? user.profile.toObject() : {};
    const next_ = { ...current };

    if (input.headline !== undefined) next_.headline = text(input.headline, 120);
    if (input.bio !== undefined) next_.bio = text(input.bio, 1200);
    if (input.location !== undefined) next_.location = text(input.location, 80);
    if (input.avatarUrl !== undefined) next_.avatarUrl = cloudUrl(input.avatarUrl);
    if (input.experienceYears !== undefined) {
      const n = Number(input.experienceYears);
      next_.experienceYears = Number.isFinite(n) && n >= 0 && n <= 60 ? n : null;
    }
    if (Array.isArray(input.skills)) {
      next_.skills = [...new Set(input.skills.map((x) => text(x, 40)).filter(Boolean))].slice(0, 20);
    }
    if (input.links) {
      next_.links = {
        linkedin: httpUrl(input.links.linkedin),
        github: httpUrl(input.links.github),
        website: httpUrl(input.links.website),
      };
    }
    if (Array.isArray(input.education)) {
      next_.education = input.education
        .map((e) => ({
          level: text(e.level, 80),
          field: text(e.field, 120),
          institution: text(e.institution, 160),
          status: e.status === "completed" ? "completed" : "studying",
          startYear: year(e.startYear),
          endYear: year(e.endYear),
        }))
        .filter((e) => e.level || e.institution || e.field)
        .slice(0, 10);
    }
    // Certificates are an instructor credential – learners cannot set them.
    if (Array.isArray(input.certificates) && user.role !== "learner") {
      next_.certificates = input.certificates
        .map((c) => ({
          title: text(c.title, 160),
          issuer: text(c.issuer, 160),
          issuedOn: text(c.issuedOn, 20),
          credentialUrl: httpUrl(c.credentialUrl),
          fileUrl: cloudUrl(c.fileUrl),
          filePublicId: text(c.filePublicId, 300),
        }))
        .filter((c) => c.title)
        .slice(0, 20);
    }

    user.set("profile", next_);
    await user.save();
    return res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me, updateProfile };
