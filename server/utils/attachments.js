// Helpers for file metadata that the browser uploads straight to Cloudinary.
// The API never receives file bytes – only the resulting URL + metadata – so every
// URL is validated to make sure it really points at our Cloudinary delivery host.

const CLOUDINARY_HOST = "https://res.cloudinary.com/";

const EXT_KIND = {
  jpg: "image", jpeg: "image", png: "image", gif: "image", webp: "image", svg: "image",
  mp4: "video", webm: "video", mov: "video", mkv: "video",
  pdf: "pdf",
  doc: "doc", docx: "doc", txt: "doc", rtf: "doc", odt: "doc",
  ppt: "ppt", pptx: "ppt", key: "ppt", odp: "ppt",
  xls: "sheet", xlsx: "sheet", csv: "sheet", ods: "sheet",
  zip: "archive", rar: "archive",
};

function kindFrom({ format, resourceType, name } = {}) {
  const ext = String(format || (name || "").split(".").pop() || "").toLowerCase();
  if (EXT_KIND[ext]) return EXT_KIND[ext];
  if (resourceType === "image") return "image";
  if (resourceType === "video") return "video";
  return "other";
}

function isCloudinaryUrl(url) {
  return typeof url === "string" && url.startsWith(CLOUDINARY_HOST) && url.length < 1000;
}

/** Return a clean attachment object, or null if the input is not acceptable. */
function sanitizeAttachment(raw) {
  if (!raw || !isCloudinaryUrl(raw.url)) return null;
  const name = String(raw.name || "Attachment").trim().slice(0, 160);
  return {
    name,
    url: raw.url,
    publicId: String(raw.publicId || "").slice(0, 300),
    format: String(raw.format || "").toLowerCase().slice(0, 12),
    bytes: Number.isFinite(Number(raw.bytes)) ? Number(raw.bytes) : 0,
    kind: kindFrom({ format: raw.format, resourceType: raw.resourceType, name }),
  };
}

function sanitizeAttachments(list, max = 10) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, max).map(sanitizeAttachment).filter(Boolean);
}

/** External (non-Cloudinary) links such as GitHub repos or Google Drive folders. */
function sanitizeLinks(list, max = 10) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, max)
    .map((l) => ({ title: String(l?.title || "").trim().slice(0, 120), url: String(l?.url || "").trim() }))
    .filter((l) => /^https?:\/\/\S+$/i.test(l.url) && l.url.length < 1000)
    .map((l) => ({ ...l, title: l.title || l.url }));
}

const RESOURCE_TYPE_BY_KIND = { image: "image", pdf: "pdf", doc: "doc", ppt: "ppt", sheet: "csv" };

/** Lecture notes: Cloudinary files or plain external links. Returns Lesson.resources entries. */
function sanitizeResources(list, max = 30) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, max)
    .map((r) => {
      const title = String(r?.title || r?.name || "").trim().slice(0, 160);
      const url = String(r?.url || "").trim();
      if (!title || !url) return null;
      if (r.type === "link" || !isCloudinaryUrl(url)) {
        if (!/^https?:\/\/\S+$/i.test(url) || url.length > 1000) return null;
        return { title, type: "link", url, publicId: "", format: "", bytes: 0 };
      }
      const kind = kindFrom({ format: r.format, resourceType: r.resourceType, name: title });
      return {
        title,
        type: RESOURCE_TYPE_BY_KIND[kind] || "other",
        url,
        publicId: String(r.publicId || "").slice(0, 300),
        format: String(r.format || "").toLowerCase().slice(0, 12),
        bytes: Number.isFinite(Number(r.bytes)) ? Number(r.bytes) : 0,
      };
    })
    .filter(Boolean);
}

module.exports = { sanitizeResources, isCloudinaryUrl, kindFrom, sanitizeAttachment, sanitizeAttachments, sanitizeLinks };
