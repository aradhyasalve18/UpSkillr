import { FileText, FileImage, FileVideo, FileSpreadsheet, Presentation, FileArchive, File as FileIcon, Link2 } from "lucide-react";

export const initials = (name = "") =>
  name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "?";

const AVATAR_COLORS = ["#2850D6", "#0F766E", "#B45309", "#7C3AED", "#BE123C", "#0369A1", "#4D7C0F", "#9333EA"];
export const avatarColor = (name = "") => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};

export function errMsg(err, fallback = "Something went wrong. Please try again.") {
  return err?.response?.data?.message || err?.response?.data?.errors?.[0]?.message || err?.message || fallback;
}

export function timeAgo(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export const formatDate = (ts) =>
  ts ? new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
export const formatDateTime = (ts) =>
  ts ? new Date(ts).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

export function formatBytes(bytes = 0) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Countdown for assignment deadlines → { overdue, text } */
export function timeLeft(deadline) {
  if (!deadline) return null;
  const ms = new Date(deadline).getTime() - Date.now();
  const abs = Math.abs(ms);
  const h = Math.floor(abs / 3600000);
  const m = Math.floor((abs % 3600000) / 60000);
  const text = h >= 48 ? `${Math.floor(h / 24)} days` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  return { overdue: ms < 0, text };
}

export const FILE_META = {
  image: { icon: FileImage, label: "Image", tone: "bg-rose-50 text-rose-700" },
  video: { icon: FileVideo, label: "Video", tone: "bg-sky-50 text-sky-700" },
  pdf: { icon: FileText, label: "PDF", tone: "bg-error-50 text-error" },
  doc: { icon: FileText, label: "Document", tone: "bg-brand-50 text-brand-700" },
  ppt: { icon: Presentation, label: "Slides", tone: "bg-accent-50 text-accent-700" },
  sheet: { icon: FileSpreadsheet, label: "Sheet", tone: "bg-success-50 text-success-700" },
  csv: { icon: FileSpreadsheet, label: "Dataset", tone: "bg-success-50 text-success-700" },
  archive: { icon: FileArchive, label: "Archive", tone: "bg-slate-100 text-ink-soft" },
  link: { icon: Link2, label: "Link", tone: "bg-brand-50 text-brand-700" },
  other: { icon: FileIcon, label: "File", tone: "bg-slate-100 text-ink-soft" },
};
export const fileMeta = (kind) => FILE_META[kind] || FILE_META.other;

/** Force the browser to download a Cloudinary file instead of opening it. */
export const downloadUrl = (url = "") => (url.includes("/upload/") ? url.replace("/upload/", "/upload/fl_attachment/") : url);

/** Office files can't render in a browser tab – open them in Microsoft's viewer. */
export function openUrl(file) {
  const kind = file.kind || file.type;
  const url = file.url || "";
  if (["doc", "ppt", "sheet"].includes(kind) && url.includes("res.cloudinary.com") && !/\.txt$/i.test(url)) {
    return `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`;
  }
  return url;
}

/** API course → shape the UI components use. */
export function normalizeCourse(c) {
  if (!c) return c;
  const instructor = c.instructor && typeof c.instructor === "object" ? c.instructor : null;
  return {
    ...c,
    id: c._id,
    rating: c.avgRating || 0,
    ratingCount: c.numRatings || 0,
    learners: c.learnersCount || 0,
    updated: c.updatedAt || c.createdAt,
    instructorUser: instructor,
    lessons: (c.lessons || []).map((l) => ({ ...l, id: l._id })),
  };
}
