import { useCallback, useEffect, useState } from "react";
import { Activity, BookOpen, GraduationCap, RefreshCw, Search, TrendingUp, Users } from "lucide-react";
import { adminApi } from "../services/api";
import { Alert, Button, PageHeader, PageLoader, RatingStars, StatCard, StatusBadge } from "../components/ui";
import { timeAgo } from "../utils/format";

export default function AdminDashboard() {
  const [query, setQuery] = useState("");
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, a] = await Promise.all([adminApi.stats(), adminApi.activity()]);
      setStats(s.data?.data || null);
      setActivity(Array.isArray(a.data?.data) ? a.data.data : []);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load the admin overview.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading) return <PageLoader label="Loading platform overview…" />;
  if (error) return <div className="container-page py-16"><Alert tone="error">{error}</Alert><Button className="mt-4" onClick={load}><RefreshCw size={15} /> Retry</Button></div>;

  const courses = (stats?.courses || []).filter((c) => (c.title || "").toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="container-page py-10">
      <PageHeader eyebrow="Admin console" title="Platform overview" actions={<Button variant="secondary" onClick={load}><RefreshCw size={15} /> Refresh</Button>} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total users" value={(stats?.totalUsers ?? 0).toLocaleString()} />
        <StatCard icon={BookOpen} label="Courses" value={(stats?.totalCourses ?? 0).toLocaleString()} hint={`${stats?.publishedCourses ?? 0} published`} tone="success" />
        <StatCard icon={GraduationCap} label="Enrolments" value={(stats?.totalEnrollments ?? 0).toLocaleString()} tone="warn" />
        <StatCard icon={TrendingUp} label="Average rating" value={Number(stats?.avgRating ?? 0).toFixed(2)} tone="rose" />
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl">Course review</h2>
            <div className="relative"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courses" aria-label="Search courses" className="input !py-2 pl-9" /></div>
          </div>
          <div className="card overflow-hidden"><div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead><tr className="border-b border-line bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-ink-faint"><th className="px-5 py-3.5">Course</th><th className="px-5 py-3.5">Category</th><th className="px-5 py-3.5">Rating</th><th className="px-5 py-3.5">Status</th></tr></thead>
              <tbody className="divide-y divide-line">
                {courses.length === 0 ? <tr><td colSpan={4} className="px-5 py-10 text-center text-ink-faint">No courses found.</td></tr> : courses.map((c) => (
                  <tr key={c._id}>
                    <td className="px-5 py-4"><p className="font-semibold">{c.title}</p>{c.instructor?.name && <p className="text-xs text-ink-faint">{c.instructor.name}</p>}</td>
                    <td className="px-5 py-4 text-ink-soft">{c.category}</td>
                    <td className="px-5 py-4"><RatingStars value={c.avgRating || 0} count={c.numRatings} size={12} /></td>
                    <td className="px-5 py-4">{c.status === "published" ? <StatusBadge tone="success">Published</StatusBadge> : <StatusBadge tone="muted">Draft</StatusBadge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        </section>

        <section>
          <h2 className="mb-4 text-xl">Recent activity</h2>
          <div className="card p-5">
            {activity.length === 0 ? <p className="text-sm text-ink-soft">No recent platform activity yet.</p> : (
              <ul className="space-y-4">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Activity size={13} /></span>
                    <p className="text-ink-soft"><b className="font-semibold text-ink">{a.actor}</b> {a.action} <b className="font-semibold text-ink">{a.target}</b><span className="ml-1.5 text-xs text-ink-faint">{timeAgo(a.timestamp)}</span></p>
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
