import { useCallback, useEffect, useState } from "react";
import { Users, BookOpen, Activity, GraduationCap, TrendingUp, Search, Star, RefreshCw } from "lucide-react";
import { adminApi } from "../services/api";


function formatTimestamp(ts) {
  if (!ts) return "";
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default function Admin() {
  const [query, setQuery] = useState("");
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      const [statsRes, activityRes] = await Promise.all([
        adminApi.stats(),
        adminApi.activity(),
      ]);
      setStats(statsRes.data?.data || null);
      setActivity(Array.isArray(activityRes.data?.data) ? activityRes.data.data : []);
      setError("");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load admin overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(() => {
    setLoading(true);
    setError("");
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const courses = stats?.courses || [];
  const filtered = courses.filter((c) =>
    (c.title || "").toLowerCase().includes(query.toLowerCase())
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16 text-sm text-ink-soft lg:px-8">
        Loading platform overview...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="rounded-md border border-error/30 bg-surface p-6">
          <p className="text-sm font-medium text-error">{error}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="mt-4 inline-flex items-center gap-2 rounded bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-900"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wide text-brand-500">Admin console</p>
          <h1 className="mt-1 font-display text-3xl font-medium text-ink">Platform overview</h1>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Total users" value={(stats?.totalUsers ?? 0).toLocaleString()} />
        <Stat icon={BookOpen} label={`Total courses (${stats?.publishedCourses ?? 0} published)`} value={(stats?.totalCourses ?? 0).toLocaleString()} />
        <Stat icon={GraduationCap} label="Total enrollments" value={(stats?.totalEnrollments ?? 0).toLocaleString()} />
        <Stat icon={TrendingUp} label="Avg. course rating" value={Number(stats?.avgRating ?? 0).toFixed(2)} />
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-medium text-ink">Course review</h2>
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses"
                className="rounded border border-border-subtle bg-surface py-2 pl-8 pr-3 text-sm focus:border-brand-500"
              />
            </div>
          </div>
          <div className="overflow-hidden rounded-md border border-border-subtle bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-3 font-medium">Course</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Rating</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-ink-soft">
                      No courses found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c._id}>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">{c.title}</p>
                        {c.instructor?.name && (
                          <p className="text-xs text-ink-soft">{c.instructor.name}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-ink-soft">{c.category}</td>
                      <td className="px-4 py-3.5">
                        <RatingStars value={c.avgRating || 0} showValue={false} size={12} count={c.numRatings} />
                      </td>
                      <td className="px-4 py-3.5">
                        {c.status === "published" ? (
                          <span className="inline-flex items-center rounded border border-success px-2.5 py-1 text-xs font-medium text-success">
                            Published
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded border border-border-subtle px-2.5 py-1 text-xs font-medium text-ink-soft">
                            Draft
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-display text-xl font-medium text-ink">Recent activity</h2>
          <div className="rounded-md border border-border-subtle bg-surface p-5">
            {activity.length === 0 ? (
              <p className="text-sm text-ink-soft">No recent platform activity recorded yet.</p>
            ) : (
              <ul className="space-y-4">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 text-sm">
                    <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded bg-canvas text-brand-500">
                      <Activity size={12} />
                    </span>
                    <p className="text-ink-soft">
                      <span className="font-medium text-ink">{a.actor}</span> {a.action}{" "}
                      <span className="font-medium text-ink">{a.target}</span>
                      <span className="ml-1.5 font-mono text-xs text-ink-soft">
                        {formatTimestamp(a.timestamp)}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-md border border-border-subtle bg-surface p-5">
      <span className="flex h-9 w-9 items-center justify-center rounded bg-canvas text-brand-500">
        <Icon size={17} />
      </span>
      <p className="mt-3 font-display text-2xl font-semibold text-ink">{value}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}


function RatingStars({ value = 0, size = 14, showValue = true, count }) {
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex items-center">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            size={size}
            className={i < full ? "fill-brand-500 text-brand-500" : "fill-transparent opacity-30"}
            strokeWidth={1.5}
          />
        ))}
      </span>
      {showValue && value > 0 && (
        <span className="font-mono text-xs opacity-90">
          {value.toFixed(1)}
          {count != null && <span className="opacity-60"> ({count.toLocaleString()})</span>}
        </span>
      )}
    </span>
  );
}
