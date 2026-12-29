import { uploadApi } from "./api";
import { formatBytes } from "../utils/format";

const KIND_BY_EXT = {
  jpg: "image", jpeg: "image", png: "image", gif: "image", webp: "image", svg: "image",
  mp4: "video", webm: "video", mov: "video",
  pdf: "pdf", doc: "doc", docx: "doc", txt: "doc", rtf: "doc",
  ppt: "ppt", pptx: "ppt", key: "ppt",
  xls: "sheet", xlsx: "sheet", csv: "sheet", zip: "archive",
};
export const kindOfFile = (nameOrExt = "") => KIND_BY_EXT[nameOrExt.split(".").pop().toLowerCase()] || "other";

/**
 * Upload one file straight to Cloudinary.
 *   1. Ask our API for a short-lived signature (secret never reaches the browser)
 *   2. POST the file to Cloudinary with progress events
 * Resolves with the metadata we store in MongoDB: { name, url, publicId, format, bytes, kind, resourceType }.
 */
export async function uploadFile(file, purpose, onProgress) {
  const sig = await uploadApi.sign(purpose);
  if (file.size > sig.maxBytes) {
    throw new Error(`"${file.name}" is ${formatBytes(file.size)}. The limit here is ${formatBytes(sig.maxBytes)}.`);
  }

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", sig.timestamp);
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);
  if (sig.allowedFormats) form.append("allowed_formats", sig.allowedFormats);

  const endpoint = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`;

  const result = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch (_e) {
        /* non-JSON error page */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body);
      else reject(new Error(body?.error?.message || "Upload failed. Please try again."));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading."));
    xhr.send(form);
  });

  const format = result.format || file.name.split(".").pop().toLowerCase();
  return {
    name: file.name,
    url: result.secure_url,
    publicId: result.public_id,
    format,
    bytes: result.bytes,
    resourceType: result.resource_type,
    kind: kindOfFile(format) !== "other" ? kindOfFile(format) : kindOfFile(file.name),
  };
}

/** Read pixel dimensions of an image file before uploading it. */
export function imageSize(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file could not be read as an image."));
    };
    img.src = url;
  });
}
