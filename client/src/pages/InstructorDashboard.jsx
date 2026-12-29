import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, ClipboardCheck, Eye, EyeOff, GraduationCap, MessagesSquare, Pencil, PlusCircle, Star, Trash2, Users } from "lucide-react";
import { courseApi, instructorApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../context/AuthContext";
import { errMsg, formatDate, normalizeCourse } from "../utils/format";
import CourseCover from "../components/CourseCover";
import { useState } from "react";
import { Alert, Avatar, Button, EmptyState, LinkButton, PageHeader, PageLoader, ProgressBar, StatCard, StatusBadge, Tabs } from "../components/ui";

function CourseRow({ c, onToggle, onDelete, busy }) {
  return (
    <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <CourseCover course={c} rounded="rounded-xl" className="w-full shrink-0 sm:w-44" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="truncate text-lg">{c.title}</h3>
          <StatusBadge tone={c.status === "published" ? "success" : "muted"}>{c.status === "published" ? "Published" : "Draft"}</StatusBadge>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{c.category} · {c.level} · {c.lessonsCount} {c.lessonsCount === 1 ? "lecture" : "lectures"} · {c.duration}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-faint">
          <span className="inline-flex items-center gap-1"><Users size={13} />{c.learners.toLocaleString()} learners</span>
          <span className="inline-flex items-center gap-1"><Star size={13} />{c.rating ? c.rating.toFixed(1) : "No ratings"}</span>
          <span>Updated {formatDate(c.updated)}</span>
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <LinkButton to={`/instructor/courses/${c.id}/edit`} size="sm"><Pencil size={14} /> Edit</LinkButton>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => onToggle(c)}>{c.status === "published" ? <><EyeOff size={14} /> Unpublish</> : <><Eye size={14} /> Publish</>}</Button>
        <Button size="sm" variant="danger" disabled={busy} onClick={() => onDelete(c)} aria-label={`Delete ${c.title}`}><Trash2 size={14} /></Button>
      </div>
    </div>
  );
}

export default function InstructorDashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "overview";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const courses = useFetch(async () => (await courseApi.mine()).map(normalizeCourse), []);
  const overview = useFetch(() => instructorApi.overview(), []);
  const students = useFetch(() => instructorApi.students(), [], { enabled: tab === "students" });
  const list = courses.data || [];
  const ov = overview.data;

  const toggle = async (c) => {
    setBusy(true); setError("");
    try { await courseApi.publish(c.id); await Promise.all([courses.reload(), overview.reload()]); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete “${c.title}”? Its lectures, doubts, submissions and enrollents will be permanently removed.`)) return;
    setBusy(true); setError("");
    try { await courseApi.remove(c.id); await Promise.all([courses.reload(), overview.reload()]); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const noCourses = <EmptyState icon={BookOpen} title="You haven't created a course yet" description="Create a course, upload your first lecture and publish when you're ready." action={<LinkButton to="/instructor/new"><PlusCircle size={16} /> Create course</LinkButton>} />;

  return (
    <div className="container-page py-10">
      <PageHeader eyebrow="Instructor dashboard" title={`Hi ${user?.name?.split(" ")[0]}, here's your classroom`} description="Create courses, answer doubts live and review what your students submit."
        actions={<LinkButton to="/instructor/new"><PlusCircle size={16} /> New course</LinkButton>} />

      {!user.profileComplete && (
        <Alert tone="info" className="mt-6">Add your headline, education and certificates so learners can trust who's teaching them. <Link to="/profile" className="font-semibold underline">Complete profile</Link></Alert>
      )}
      {error && <Alert tone="error" className="mt-6">{error}</Alert>}

      <Tabs className="mt-8" value={tab} onChange={(t) => setParams(t === "overview" ? {} : { tab: t })} tabs={[{ id: "overview", label: "Overview" }, { id: "courses", label: "My courses", count: list.length }, { id: "students", label: "Students" }]} />

      <div className="mt-8">
        {tab === "overview" && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={BookOpen} label="Courses" value={ov?.courses ?? "–"} hint={ov ? `${ov.published} published` : ""} />
              <StatCard icon={Users} label="Learners enrolled" value={ov ? ov.learners.toLocaleString() : "–"} tone="success" />
              <StatCard icon={MessagesSquare} label="Open doubts" value={ov?.openDoubts ?? "–"} tone="warn" hint="Waiting for your reply" />
              <StatCard icon={ClipboardCheck} label="To grade" value={ov?.pendingSubmissions ?? "–"} tone="rose" hint="Pending submissions" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Link to="/instructor/doubts" className="card flex items-center gap-4 p-5 transition hover:shadow-raised"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-50 text-accent-700"><MessagesSquare size={22} /></span><div><p className="font-bold">Doubts inbox</p><p className="text-sm text-ink-soft">See who asked what — live — and reply with files.</p></div></Link>
              <Link to="/instructor/submissions" className="card flex items-center gap-4 p-5 transition hover:shadow-raised"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><ClipboardCheck size={22} /></span><div><p className="font-bold">Submissions</p><p className="text-sm text-ink-soft">Review student work, grade it and leave feedback.</p></div></Link>
            </div>
            <section className="mt-10">
              <h2 className="mb-4 text-xl">Your courses</h2>
              {courses.loading ? <PageLoader /> : list.length === 0 ? noCourses : <div className="space-y-4">{list.slice(0, 3).map((c) => <CourseRow key={c.id} c={c} onToggle={toggle} onDelete={remove} busy={busy} />)}{list.length > 3 && <button onClick={() => setParams({ tab: "courses" })} className="text-sm font-semibold text-brand-700 hover:underline">View all {list.length} courses</button>}</div>}
            </section>
          </>
        )}

        {tab === "courses" && (courses.loading ? <PageLoader /> : list.length === 0 ? noCourses : <div className="space-y-4">{list.map((c) => <CourseRow key={c.id} c={c} onToggle={toggle} onDelete={remove} busy={busy} />)}</div>)}

        {tab === "students" && (students.loading ? <PageLoader /> : !students.data?.length ? (
          <EmptyState icon={GraduationCap} title="No students yet" description="Once learners enrol in your published courses, you'll see their progress here." />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead><tr className="border-b border-line bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-ink-faint"><th className="px-5 py-3.5">Student</th><th className="px-5 py-3.5">Course</th><th className="w-52 px-5 py-3.5">Progress</th><th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5">Enrolled</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {students.data.map((s) => (
                    <tr key={s._id}>
                      <td className="px-5 py-4"><div className="flex items-center gap-3"><Avatar name={s.learner?.name || "?"} src={s.learner?.profile?.avatarUrl} size={34} /><div><p className="font-semibold">{s.learner?.name || "Deleted user"}</p><p className="text-xs text-ink-faint">{s.learner?.profile?.headline || s.learner?.email}</p></div></div></td>
                      <td className="px-5 py-4 text-ink-soft">{s.course?.title}</td>
                      <td className="px-5 py-4"><div className="flex items-center gap-3"><ProgressBar className="flex-1" percent={s.percent} /><span className="w-10 text-right text-xs font-bold tabular-nums">{s.percent}%</span></div></td>
                      <td className="px-5 py-4">{s.percent === 100 ? <StatusBadge tone="success">Completed</StatusBadge> : <StatusBadge tone="brand">In progress</StatusBadge>}</td>
                      <td className="px-5 py-4 text-ink-faint">{formatDate(s.enrolledAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
