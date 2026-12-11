import { Code2, Cloud, LineChart, PenTool, Briefcase, LayoutGrid } from "lucide-react";

export const LEVELS = ["Beginner", "Intermediate", "Advanced"];

// One quiet colour per category. Class names are written out in full so Tailwind can see them.
export const CATEGORY_META = {
  "Web Development": { icon: Code2, dot: "bg-brand-500", tile: "bg-brand-50 text-brand-700", hex: "#2850D6" },
  "Cloud & DevOps": { icon: Cloud, dot: "bg-sky-500", tile: "bg-sky-50 text-sky-700", hex: "#0284C7" },
  "Data & Analytics": { icon: LineChart, dot: "bg-accent-500", tile: "bg-accent-50 text-accent-700", hex: "#D97706" },
  Design: { icon: PenTool, dot: "bg-rose-500", tile: "bg-rose-50 text-rose-700", hex: "#E11D48" },
  "Business & Product": { icon: Briefcase, dot: "bg-success-500", tile: "bg-success-50 text-success-700", hex: "#059669" },
};
export const CATEGORIES = Object.keys(CATEGORY_META);
export const categoryMeta = (cat) =>
  CATEGORY_META[cat] || { icon: LayoutGrid, dot: "bg-slate-400", tile: "bg-slate-100 text-ink-soft", hex: "#64748B" };

// Cover images: shown at 16:9 on cards and as the hero background on the course page.
export const COVER = { width: 1280, height: 720, minWidth: 960, minHeight: 540, maxMB: 5 };

// Fallback colours for courses without an uploaded cover.
export const HERO_COLORS = ["#2850D6", "#0F766E", "#B45309", "#7C3AED", "#BE123C", "#334155"];

export const TOKEN_KEY = "upskillr_token";
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL.replace(/\/api\/?$/, "");
