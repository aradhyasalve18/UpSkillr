const mongoose = require("mongoose");

// Reusable sub-document for any file stored in Cloudinary.
// Only the delivery URL and metadata live in MongoDB – never the file itself.
const attachmentSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "Attachment" },
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    format: { type: String, default: "" },
    bytes: { type: Number, default: 0 },
    kind: {
      type: String,
      enum: ["image", "video", "pdf", "doc", "ppt", "sheet", "archive", "other"],
      default: "other",
    },
  },
  { _id: false }
);

module.exports = attachmentSchema;
