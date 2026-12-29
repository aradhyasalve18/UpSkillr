import { Link } from "react-router-dom";
import { Loader2, Star, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { avatarColor, initials } from "../utils/format";

export const cx = (...a) => a.filter(Boolean).join(" ");

export function Button({ variant = "primary", size, loading, className, children, ...props }) {
  return (
    <button {...props} disabled={props.disabled || loading} className={cx("btn", `btn-${variant}`, size === "sm" && "btn-sm", className)}>
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
}

/** Link that looks like a button. */
export function LinkButton({ to, variant = "primary", size, className, children, ...props }) {
  return (
    <Link to={to} {...props} className={cx("btn", `btn-${variant}`, size === "sm" && "btn-sm", className)}>
      {children}
    </Link>
  );
}

export function Avatar({ name = "", src, size = 32, className }) {
  if (src) return <img src={src} alt={name} width={size} height={size} className={cx("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  return (
    <span
      aria-hidden="true"
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, background: avatarColor(name), fontSize: Math.max(10, size * 0.38) }}
    >
      {initials(name)}
    </span>
  );
}

export function ProgressBar({ percent = 0, label, done, className }) {
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className={cx("w-full", className)}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-ink-soft">{label}</span>
          <span className="font-semibold tabular-nums text-ink">{p}%</span>
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
        <div className={cx("h-full rounded-full transition-all duration-500", done || p === 100 ? "bg-success-500" : "bg-brand-500")} style={{ width: `${p}%` }} />
      </div>
    </div>
  );
}

/** Soft pill with a status dot, e.g. Completed / In progress. */
export function StatusBadge({ tone = "muted", children, dot = true }) {
  const dots = { brand: "bg-brand-500", success: "bg-success-500", warn: "bg-accent-500", muted: "bg-slate-400", danger: "bg-error" };
  return (
    <span className={cx("pill", `pill-${tone}`)}>
      {dot && <span className={cx("h-1.5 w-1.5 rounded-full", dots[tone])} />}
      {children}
    </span>
  );
}

export function RatingStars({ value = 0, size = 14, count, showValue = true }) {
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex" aria-label={`${value.toFixed(1)} out of 5`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} size={size} strokeWidth={1.5} className={i < full ? "fill-accent-500 text-accent-500" : "fill-slate-100 text-slate-300"} />
        ))}
      </span>
      {showValue && value > 0 && (
        <span className="text-xs font-semibold tabular-nums text-ink">
          {value.toFixed(1)}
          {count != null && <span className="ml-1 font-normal text-ink-faint">({count.toLocaleString()})</span>}
        </span>
      )}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cx("flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center", className)}>
      {Icon && (
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon size={22} />
        </span>
      )}
      <h3 className="text-lg">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-soft">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cx("animate-spin text-brand-600", className)} size={20} />;
}

export function PageLoader({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-3 py-24 text-sm text-ink-soft">
      <Spinner /> {label}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1.5 text-3xl sm:text-[34px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = "brand" }) {
  const tones = { brand: "bg-brand-50 text-brand-600", success: "bg-success-50 text-success-700", warn: "bg-accent-50 text-accent-700", rose: "bg-rose-50 text-rose-600" };
  return (
    <div className="card flex items-start gap-4 p-5">
      {Icon && (
        <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
          <Icon size={20} />
        </span>
      )}
      <div>
        <p className="text-sm font-medium text-ink-soft">{label}</p>
        <p className="mt-0.5 font-display text-3xl font-extrabold tabular-nums text-ink">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-ink-faint">{hint}</p>}
      </div>
    </div>
  );
}

export function Field({ label, hint, error, children, className }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-error">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export const Input = ({ className, ...p }) => <input {...p} className={cx("input", className)} />;
export const Textarea = ({ className, rows = 4, ...p }) => <textarea {...p} rows={rows} className={cx("input resize-y", className)} />;
export const Select = ({ className, options, children, ...p }) => (
  <select {...p} className={cx("input appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9", className)}
    style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748B' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
    {options ? options.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)) : children}
  </select>
);

/** Segmented tab bar. tabs = [{ id, label, count? }] */
export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cx("flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors",
            value === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-ink-soft hover:text-ink"
          )}
        >
          {t.icon && <t.icon size={16} />}
          {t.label}
          {t.count != null && t.count > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Alert({ tone = "info", children, className }) {
  const map = {
    info: ["bg-brand-50 text-brand-800 border-brand-100", Info],
    success: ["bg-success-50 text-success-700 border-success-100", CheckCircle2],
    warn: ["bg-accent-50 text-accent-700 border-accent-100", AlertCircle],
    error: ["bg-error-50 text-error border-error-100", AlertCircle],
  };
  const [cls, Icon] = map[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm", cls, className)}>
      <Icon size={16} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("animate-pulse rounded-xl bg-slate-200/70", className)} />;
}

/** Brand logo mark used in navbar, footer and auth screens. */
export function Logo({ size = 34, withText = true, light }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="11" fill={light ? "#fff" : "#2850D6"} />
        <path d="M12 12v10.5a8 8 0 0 0 16 0V12" fill="none" stroke={light ? "#2850D6" : "#fff"} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="28" cy="11" r="2.4" fill="#FBBF24" />
      </svg>
      {withText && <span className={cx("font-display text-[21px] font-extrabold tracking-tight", light ? "text-white" : "text-ink")}>UpSkillr</span>}
    </span>
  );
}
