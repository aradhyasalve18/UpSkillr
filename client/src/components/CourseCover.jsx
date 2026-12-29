import { categoryMeta } from "../constants";

/**
 * 16:9 cover used on cards and as the course hero. Shows the instructor's uploaded image,
 * or — until one is uploaded — a clean generated cover (brand gradient + category icon).
 */
export default function CourseCover({ course, className = "", rounded = "" }) {
  const meta = categoryMeta(course.category);
  const Icon = meta.icon;
  const color = course.heroColor || "#2850D6";

  if (course.coverImage) {
    return (
      <div className={`relative aspect-video overflow-hidden bg-slate-100 ${rounded} ${className}`}>
        <img src={course.coverImage} alt="" loading="lazy" className="h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`relative aspect-video overflow-hidden ${rounded} ${className}`}
      style={{ background: `linear-gradient(135deg, ${color} 0%, ${color}D9 55%, #0F172A 140%)` }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-[0.12]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={`dots-${course.id || course.slug}`} width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.6" fill="#fff" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#dots-${course.id || course.slug})`} />
      </svg>
      <div className="absolute -right-6 -top-6 h-36 w-36 rounded-full bg-white/10" />
      <div className="absolute -bottom-10 left-8 h-32 w-32 rounded-full bg-white/10" />
      <Icon className="absolute bottom-4 right-4 text-white/85" size={44} strokeWidth={1.5} />
    </div>
  );
}
