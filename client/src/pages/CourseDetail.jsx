import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Award, BarChart3, CalendarClock, CheckCircle2, Clock, ClipboardCheck, ExternalLink, FolderOpen, GraduationCap, Globe, MessagesSquare, Settings2, Users } from "lucide-react";
import { courseApi, enrollmentApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import useEnrollments from "../hooks/useEnrollments";
import { useAuth } from "../context/AuthContext";
import { errMsg, formatDate, normalizeCourse } from "../utils/format";
import { categoryMeta } from "../constants";
import CourseCover from "../components/CourseCover";
import SyllabusPath from "../components/SyllabusPath";
import RatingModal from "../components/RatingModal";
import { Alert, Avatar, Button, LinkButton, PageLoader, ProgressBar, RatingStars } from "../components/ui";

function InstructorCard({ teacher }) {
  const p = teacher?.profile || {};
  const edu = p.education?.[0];
  return (
    <section className="mt-12">
      <h2 className="text-2xl">Your instructor</h2>
      <div className="card mt-5 p-6">
        <div className="flex items-start gap-4">
          <Avatar name={teacher.name} src={p.avatarUrl} size={64} />
          <div className="min-w-0">
            <p className="text-lg font-bold">{teacher.name}</p>
            {p.headline && <p className="text-sm text-ink-soft">{p.headline}</p>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-faint">
              {p.experienceYears != null && <span>{p.experienceYears}+ years of experience</span>}
              {edu && <span className="inline-flex items-center gap-1"><GraduationCap size={13} />{[edu.level, edu.field].filter(Boolean).join(" · ")}{edu.institution ? `, ${edu.institution}` : ""}</span>}
            </div>
          </div>
        </div>
        {p.bio && <p className="mt-4 text-sm text-ink-soft">{p.bio}</p>}
        {p.skills?.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{p.skills.map((s) => <span key={s} className="pill pill-muted">{s}</span>)}</div>}
        {p.certificates?.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink-faint">Certifications</p>
            <ul className="space-y-2">
              {p.certificates.map((c, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-700"><Award size={16} /></span>
                  <span className="min-w-0 flex-1"><span className="font-semibold">{c.title}</span>{c.issuer && <span className="text-ink-faint"> · {c.issuer}</span>}</span>
                  {(c.credentialUrl || c.fileUrl) && <a href={c.credentialUrl || c.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">Verify <ExternalLink size={12} /></a>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {(p.links?.linkedin || p.links?.github || p.links?.website) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {[["LinkedIn", p.links.linkedin], ["GitHub", p.links.github], ["Website", p.links.website]].filter(([, u]) => u).map(([label, u]) => (
              <a key={label} href={u} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">{label} <ExternalLink size={12} /></a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function CourseDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { progressFor, enrol } = useEnrollments();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { data: course, loading, error: loadError, reload } = useFetch(async () => normalizeCourse(await courseApi.detail(slug)), [slug, user?._id]);
  const { data: reviews, reload: reloadReviews } = useFetch(() => (course ? courseApi.reviews(course.id) : []), [course?.id], { enabled: Boolean(course) });

  if (loading) return <PageLoader label="Loading course…" />;
  if (loadError || !course) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-2xl">Course not found</h1>
        <p className="mt-2 text-sm text-ink-soft">It may have been unpublished. Try browsing the catalog instead.</p>
        <LinkButton to="/courses" className="mt-6">Back to courses</LinkButton>
      </div>
    );
  }

  const progress = progressFor(course.id);
  const teacher = course.instructorUser;
  const meta = categoryMeta(course.category);
  const isOwner = course.isOwner;
  const isStaffViewer = user?.role === "instructor" || user?.role === "admin";
  const canReview = user?.role === "learner" && progress.percent === 100 && !(reviews || []).some((r) => r.learnerName === user.name);

  const handleEnrol = async () => {
    if (!user) return navigate("/login", { state: { from: `/courses/${course.slug}`, enforceRole: "learner" } });
    setBusy(true);
    setError("");
    try {
      await enrol(course.id);
      navigate(`/learn/${course.slug}`);
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  const submitReview = async (rating, comment) => {
    await enrollmentApi.submitReview(course.id, { rating, comment });
    setReviewOpen(false);
    reload();
    reloadReviews();
  };

  const perks = [[MessagesSquare, "Live doubt chat with your instructor"], [FolderOpen, "Notes, slides and PDFs for each lecture"], [ClipboardCheck, "Assignments & quizzes with deadlines"]];

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-ink">
        <div className="absolute inset-0 -z-10">
          <CourseCover course={course} className="!aspect-auto h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/85 to-ink/60" />
        </div>
        <div className="container-page py-14 text-white lg:py-16">
          <nav className="flex items-center gap-2 text-xs text-white/70" aria-label="Breadcrumb">
            <Link to="/courses" className="hover:text-white">Courses</Link><span>/</span>
            <span className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${meta.dot}`} />{course.category}</span>
          </nav>
          <h1 className="mt-4 max-w-3xl text-3xl !text-white sm:text-[42px] sm:leading-[1.1]">{course.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">{course.tagline}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/85">
            {course.ratingCount > 0 && <RatingStars value={course.rating} count={course.ratingCount} />}
            <span className="inline-flex items-center gap-1.5"><Users size={15} />{course.learners.toLocaleString()} learners</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={15} />{course.duration}</span>
            <span className="inline-flex items-center gap-1.5"><BarChart3 size={15} />{course.level}</span>
            <span className="inline-flex items-center gap-1.5"><Globe size={15} />{course.language}</span>
          </div>
          {teacher && <p className="mt-5 flex items-center gap-2.5 text-sm text-white/85"><Avatar name={teacher.name} src={teacher.profile?.avatarUrl} size={28} /> Taught by <b className="text-white">{teacher.name}</b></p>}
        </div>
      </section>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_370px]">
        <div className="min-w-0">
          {course.status === "draft" && <Alert tone="warn" className="mb-8">This course is a draft — only you can see it. Publish it from the course editor when you're ready.</Alert>}

          {course.outcomes?.length > 0 && (
            <section>
              <h2 className="text-2xl">What you'll be able to do</h2>
              <ul className="card mt-5 grid gap-3.5 p-6 sm:grid-cols-2">
                {course.outcomes.map((o) => <li key={o} className="flex items-start gap-3 text-sm text-ink-soft"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success-600" />{o}</li>)}
              </ul>
            </section>
          )}

          <section className="mt-12">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl">Course syllabus</h2>
              <span className="text-sm text-ink-faint">{course.lessonsCount} lectures · {course.duration}</span>
            </div>
            {progress.isEnrolled && <ProgressBar className="mb-5" percent={progress.percent} label={`${progress.completed} of ${course.lessonsCount} lectures complete`} />}
            <div className="card p-4 sm:p-5">
              <SyllabusPath lessons={course.lessons} completedLessonIds={progress.completedLessonIds} interactive={progress.isEnrolled || isOwner} onSelect={(l) => navigate(`/learn/${course.slug}?lesson=${l.id}`)} />
              {course.lessons.length === 0 && <p className="py-6 text-center text-sm text-ink-faint">The instructor hasn't added lectures yet.</p>}
            </div>
          </section>

          {course.requirements?.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl">Requirements</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-ink-soft marker:text-brand-500">{course.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
            </section>
          )}

          {teacher && <InstructorCard teacher={teacher} />}

          <section className="mt-12">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl">Learner feedback</h2>
              {canReview && <Button variant="secondary" size="sm" onClick={() => setReviewOpen((o) => !o)}>{reviewOpen ? "Cancel" : "Rate this course"}</Button>}
            </div>
            {reviewOpen && <div className="mb-6"><RatingModal onSubmit={submitReview} onCancel={() => setReviewOpen(false)} /></div>}
            {!reviews?.length ? (
              <p className="text-sm text-ink-soft">No reviews yet — finish the course to leave the first one.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="card p-5">
                    <div className="flex items-center gap-3"><Avatar name={r.learnerName} size={36} /><div className="flex-1"><p className="text-sm font-semibold">{r.learnerName}</p><RatingStars value={r.rating} showValue={false} size={13} /></div><span className="text-xs text-ink-faint">{formatDate(r.date)}</span></div>
                    <p className="mt-3 text-sm text-ink-soft">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6 shadow-raised">
            {progress.isEnrolled ? (
              <>
                <p className="flex items-center gap-2 text-sm font-bold text-success-700"><CheckCircle2 size={17} /> You're enrolled</p>
                <ProgressBar className="mt-4" percent={progress.percent} label={`${progress.completed} of ${course.lessonsCount} lectures`} />
                <LinkButton to={`/learn/${course.slug}`} className="mt-5 w-full">{progress.percent === 0 ? "Start course" : progress.percent === 100 ? "Review course" : "Continue learning"}</LinkButton>
              </>
            ) : isOwner || isStaffViewer ? (
              <>
                <p className="font-display text-3xl font-extrabold">Free</p>
                {isOwner ? (
                  <div className="mt-5 grid gap-2"><LinkButton to={`/instructor/courses/${course.id}/edit`}><Settings2 size={16} /> Manage course</LinkButton><LinkButton to={`/learn/${course.slug}`} variant="secondary">Preview as learner</LinkButton></div>
                ) : <p className="mt-4 rounded-xl bg-slate-100 px-4 py-3 text-center text-sm font-medium text-ink-soft">Preview mode ({user.role})</p>}
              </>
            ) : (
              <>
                <p className="font-display text-3xl font-extrabold">Free</p>
                <p className="text-sm text-ink-faint">Full access, no time limit</p>
                <Button onClick={handleEnrol} loading={busy} className="mt-5 w-full">Enrol now</Button>
                {error && <Alert tone="error" className="mt-3">{error}</Alert>}
              </>
            )}

            <ul className="mt-6 space-y-3 border-t border-line pt-5 text-sm text-ink-soft">
              {perks.map(([Icon, text]) => <li key={text} className="flex items-center gap-3"><Icon size={16} className="shrink-0 text-brand-600" />{text}</li>)}
            </ul>
            <ul className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm text-ink-soft">
              <li className="flex items-center gap-3"><Clock size={15} className="text-ink-faint" />{course.duration} total</li>
              <li className="flex items-center gap-3"><CalendarClock size={15} className="text-ink-faint" />Updated {formatDate(course.updated)}</li>
              <li className="flex items-center gap-3"><BarChart3 size={15} className="text-ink-faint" />{course.level} level</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
