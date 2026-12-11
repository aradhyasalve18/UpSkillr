const cloudinary = require("../config/cloudinary");
const httpError = require("../utils/httpError");

const MB = 1024 * 1024;

// What each kind of upload is allowed to be. The browser uploads straight to Cloudinary using a
// short-lived signature issued here, so API secrets never reach the client and the API never
// has to proxy large video files.
const PURPOSES = {
  cover: { folder: "covers", resourceType: "image", roles: ["instructor", "admin"], maxBytes: 5 * MB, formats: "jpg,jpeg,png,webp" },
  avatar: { folder: "avatars", resourceType: "image", roles: ["learner", "instructor", "admin"], maxBytes: 2 * MB, formats: "jpg,jpeg,png,webp" },
  "lesson-video": { folder: "videos", resourceType: "video", roles: ["instructor", "admin"], maxBytes: 100 * MB, formats: "mp4,webm,mov" },
  "lesson-material": { folder: "materials", resourceType: "auto", roles: ["instructor", "admin"], maxBytes: 10 * MB },
  "assignment-file": { folder: "assignments", resourceType: "auto", roles: ["instructor", "admin"], maxBytes: 10 * MB },
  certificate: { folder: "certificates", resourceType: "auto", roles: ["instructor", "admin"], maxBytes: 5 * MB },
  doubt: { folder: "doubts", resourceType: "auto", roles: ["learner", "instructor", "admin"], maxBytes: 10 * MB },
  submission: { folder: "submissions", resourceType: "auto", roles: ["learner"], maxBytes: 10 * MB },
};

// POST /api/uploads/sign   { purpose }
async function signUpload(req, res, next) {
  try {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw httpError(500, "Cloudinary is not configured on the server (check CLOUDINARY_* in .env)");
    }

    const purpose = PURPOSES[req.body?.purpose];
    if (!purpose) throw httpError(422, "Unknown upload purpose");
    if (!purpose.roles.includes(req.user.role)) throw httpError(403, "You cannot upload this type of file");

    const timestamp = Math.round(Date.now() / 1000);
    const folder = `upskillr/${purpose.folder}/${req.user._id}`;
    const toSign = { timestamp, folder };
    if (purpose.formats) toSign.allowed_formats = purpose.formats;

    const signature = cloudinary.utils.api_sign_request(toSign, CLOUDINARY_API_SECRET);

    res.json({
      success: true,
      data: {
        cloudName: CLOUDINARY_CLOUD_NAME,
        apiKey: CLOUDINARY_API_KEY,
        timestamp,
        signature,
        folder,
        allowedFormats: purpose.formats || null,
        resourceType: purpose.resourceType,
        maxBytes: purpose.maxBytes,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { signUpload };
