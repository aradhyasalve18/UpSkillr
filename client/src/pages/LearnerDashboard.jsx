import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Layers, Target, Trophy, UserCog } from "lucide-react";
import useEnrollments from "../hooks/useEnrollments";
import { useAuth } from "../context/AuthContext";
import { normalizeCourse } from "../utils/format";
import CourseCard from "../components/CourseCard";
import CourseCover from "../components/CourseCover";
import { Alert, Avatar, EmptyState, LinkButton, PageHeader, PageLoader, ProgressBar, StatCard, StatusBadge, Tabs } from "../components/ui";

export default function LearnerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "overview";
  const { enrollments, loading } = useEnrollments();

  const items = enrollments.map((e) => ({ course: normalizeCourse(e.courseId), percent: e.progressPercent, completed: e.completedLessonIds.length, total: e.totalLessons, enrollment: e }));
  const inProgress = items.filter((i) => i.percent < 100);
  const finished = items.filter((i) => i.percent === 100);
  const lessonsDone = items.reduce((s, i) => s + i.completed, 0);
  const lessonsTotal = items.reduce((s, i) => s + i.total, 0);
  const overall = lessonsTotal ? Math.round((lessonsDone / lessonsTotal) * 100) : 0;

  const empty = (
    <EmptyState icon={BookOpen} title="You haven't enrolled in a course yet" description="Browse the catalog and enrol — your progress will appear here." action={<LinkButton to="/courses">Browse courses</LinkButton>} />
  );

  return (
    <div className="container-page py-10">
      <PageHeader eyebrow="Learner dashboard" title={`Welcome back, ${user?.name?.split(" ")[0]}`} description="Pick up where you left off, review your progress and ask your instructors anything." actions={<LinkButton to="/courses" variant="secondary">Find more courses</LinkButton>} />

      {!user.profileComplete && (
        <Alert tone="info" className="mt-6">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">Complete your profile (education, headline) so instructors know who they're helping.
            <Link to="/profile" className="inline-flex items-center gap-1 font-semibold underline"><UserCog size={14} /> Update profile</Link></span>
        </Alert>
      )}

      <Tabs className="mt-8" value={tab} onChange={(t) => setParams(t === "overview" ? {} : { tab: t })} tabs={[{ id: "overview", label: "Overview" }, { id: "learning", label: "My learning", count: items.length }, { id: "progress", label: "Progress" }]} />

      {loading ? <PageLoader /> : (
        <div className="mt-8">
          {tab === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard icon={GraduationCap} label="Courses enrolled" value={items.length} />
                <StatCard icon={Layers} label="Lectures completed" value={lessonsDone} tone="success" />
                <StatCard icon={Trophy} label="Courses finished" value={finished.length} tone="warn" />
              </div>
              <section className="mt-10">
                <div className="mb-5 flex items-center justify-between"><h2 className="text-xl">Continue learning</h2>{inProgress.length > 0 && <Link to="/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">Find more <ArrowRight size={14} /></Link>}</div>
                {inProgress.length === 0 ? (items.length === 0 ? empty : <EmptyState icon={Trophy} title="You're all caught up" description="Every enrolled course is complete. Find your next one in the catalog." action={<LinkButton to="/courses">Browse courses</LinkButton>} />) : (
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{inProgress.map((i) => <CourseCard key={i.course.id} course={i.course} progress={{ isEnrolled: true, percent: i.percent }} />)}</div>
                )}
              </section>
              {finished.length > 0 && (
                <section className="mt-12">
                  <div className="mb-5 flex items-center gap-3"><h2 className="text-xl">Completed</h2><StatusBadge tone="success">{finished.length} {finished.length === 1 ? "course" : "courses"} finished</StatusBadge></div>
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{finished.map((i) => <CourseCard key={i.course.id} course={i.course} progress={{ isEnrolled: true, percent: 100 }} />)}</div>
                </section>
              )}
            </>
          )}

          {tab === "learning" && (items.length === 0 ? empty : (
            <ul className="space-y-4">
              {items.map(({ course, percent, completed, total }) => (
                <li key={course.id}>
                  <Link to={`/learn/${course.slug}`} className="card flex items-center gap-5 p-4 transition hover:-translate-y-0.5 hover:shadow-raised">
                    <CourseCover course={course} rounded="rounded-xl" className="hidden w-40 shrink-0 sm:block" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink-faint">{course.category} · {course.level}</p>
                      <h3 className="mt-1 truncate text-lg">{course.title}</h3>
                      <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft"><Avatar name={course.instructorUser?.name || "I"} src={course.instructorUser?.profile?.avatarUrl} size={20} />{course.instructorUser?.name || "UpSkillr Instructor"}</p>
                      <ProgressBar className="mt-3 max-w-md" percent={percent} />
                    </div>
                    <div className="hidden shrink-0 text-right sm:block"><p className="font-display text-2xl font-extrabold tabular-nums">{percent}%</p><p className="text-xs text-ink-faint">{completed}/{total} lectures</p></div>
                  </Link>
                </li>
              ))}
            </ul>
          ))}

          {tab === "progress" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard icon={GraduationCap} label="Total enrolled" value={items.length} />
                <StatCard icon={CheckCircle2} label="Completed" value={finished.length} tone="success" />
                <StatCard icon={Layers} label="Lectures done" value={lessonsDone} />
                <StatCard icon={Target} label="Overall progress" value={`${overall}%`} tone="warn" />
              </div>
              {items.length > 0 ? (
                <section className="mt-10">
                  <h2 className="mb-4 text-xl">Course-by-course</h2>
                  <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead><tr className="border-b border-line bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-ink-faint"><th className="px-5 py-3.5">Course</th><th className="px-5 py-3.5">Lectures</th><th className="w-56 px-5 py-3.5">Progress</th><th className="px-5 py-3.5">Status</th></tr></thead>
                        <tbody className="divide-y divide-line">
                          {items.map(({ course, percent, completed, total }) => (
                            <tr key={course.id} onClick={() => navigate(`/learn/${course.slug}`)} className="cursor-pointer transition hover:bg-slate-50/70">
                              <td className="px-5 py-4"><div className="flex items-center gap-3.5"><CourseCover course={course} rounded="rounded-lg" className="w-20 shrink-0" /><div className="min-w-0"><p className="truncate font-semibold">{course.title}</p><p className="text-xs text-ink-faint">{course.category}</p></div></div></td>
                              <td className="px-5 py-4 font-medium tabular-nums text-ink-soft">{completed} / {total}</td>
                              <td className="px-5 py-4"><div className="flex items-center gap-3"><ProgressBar className="flex-1" percent={percent} /><span className="w-10 text-right text-xs font-bold tabular-nums">{percent}%</span></div></td>
                              <td className="px-5 py-4">{percent === 100 ? <StatusBadge tone="success">Completed</StatusBadge> : <StatusBadge tone="brand">In progress</StatusBadge>}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              ) : <div className="mt-10">{empty}</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
