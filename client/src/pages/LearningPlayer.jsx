import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, Circle, FileText, FolderOpen, MessagesSquare, PanelLeftClose, PanelLeft, PlayCircle } from "lucide-react";
import { assignmentApi, courseApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import useEnrollments from "../hooks/useEnrollments";
import { useAuth } from "../context/AuthContext";
import { errMsg, normalizeCourse } from "../utils/format";
import SyllabusPath from "../components/SyllabusPath";
import AssessmentQuiz from "../components/AssessmentQuiz";
import DoubtsPanel from "../components/DoubtsPanel";
import AssignmentPanel from "../components/AssignmentPanel";
import { AttachmentList } from "../components/uploads";
import { Alert, Button, EmptyState, LinkButton, PageLoader, ProgressBar, Tabs } from "../components/ui";

export default function LearningPlayer() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, authLoading } = useAuth();
  const { progressFor, enrol, completeLesson, loading: enrolLoading } = useEnrollments();
  const [sidebar, setSidebar] = useState(() => window.innerWidth >= 1024);
  const [tab, setTab] = useState("overview");
  const [videoError, setVideoError] = useState(false);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const autoEnrol = useRef(false);

  const { data: course, loading, error } = useFetch(async () => normalizeCourse(await courseApi.detail(slug)), [slug, user?._id], { enabled: Boolean(user) });
  const isLearner = user?.role === "learner";
  const isOwner = Boolean(course?.isOwner);
  const progress = course ? progressFor(course.id) : { isEnrolled: false, percent: 0, completed: 0, completedLessonIds: [] };

  useEffect(() => {
    if (!authLoading && !user) navigate("/login", { replace: true, state: { from: `/learn/${slug}` } });
  }, [authLoading, user, navigate, slug]);

  // Opening a course you aren't enrolled in enrols you (same behaviour as before).
  useEffect(() => {
    if (course && isLearner && !enrolLoading && !progress.isEnrolled && !autoEnrol.current) {
      autoEnrol.current = true;
      enrol(course.id).catch((e) => setActionError(errMsg(e)));
    }
  }, [course, isLearner, enrolLoading, progress.isEnrolled, enrol]);

  const canUse = isLearner ? progress.isEnrolled : isOwner;
  const { data: assignments, reload: reloadAssignments } = useFetch(() => assignmentApi.forCourse(course.id), [course?.id, canUse], { enabled: Boolean(course && canUse) });

  const lessonParam = params.get("lesson");
  const lesson = useMemo(() => {
    if (!course?.lessons.length) return null;
    return course.lessons.find((l) => l.id === lessonParam) || course.lessons.find((l) => !progress.completedLessonIds.includes(l.id)) || course.lessons[0];
  }, [course, lessonParam, progress.completedLessonIds]);

  useEffect(() => { setVideoError(false); setTab("overview"); setActionError(""); }, [lesson?.id]);

  if (authLoading || !user || loading || (isLearner && course && !progress.isEnrolled && enrolLoading)) return <PageLoader label="Loading your course…" />;
  if (error || !course) {
    return <div className="mx-auto max-w-lg px-5 py-24 text-center"><h1 className="text-2xl">Course not found</h1><LinkButton to="/courses" className="mt-6">Back to catalog</LinkButton></div>;
  }
  if (!canUse && !isLearner && !isOwner && user.role !== "admin") {
    return <div className="mx-auto max-w-lg px-5 py-24 text-center"><h1 className="text-2xl">Preview only</h1><p className="mt-2 text-sm text-ink-soft">Only enrolled learners can open the lectures.</p><LinkButton to={`/courses/${course.slug}`} className="mt-6">Course overview</LinkButton></div>;
  }
  if (!lesson) {
    return <div className="mx-auto max-w-lg px-5 py-24"><EmptyState icon={PlayCircle} title="No lectures yet" description="The instructor hasn't published any lectures for this course." action={<LinkButton to={`/courses/${course.slug}`}>Back to overview</LinkButton>} /></div>;
  }

  const idx = course.lessons.findIndex((l) => l.id === lesson.id);
  const prev = course.lessons[idx - 1];
  const next = course.lessons[idx + 1];
  const isQuiz = lesson.type === "assessment";
  const done = progress.completedLessonIds.includes(lesson.id);
  const lessonAssignments = (assignments || []).filter((a) => String(a.lesson) === lesson.id);
  const goTo = (l) => setParams({ lesson: l.id });
  const hasMaterials = (lesson.resources || []).length > 0;

  const markComplete = async () => {
    if (!isLearner || done || !progress.enrollmentId) return;
    setBusy(true);
    setActionError("");
    try {
      await completeLesson(progress.enrollmentId, lesson.id);
      reloadAssignments(); // submission window opens at completion time
    } catch (e) {
      setActionError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: FileText },
    { id: "notes", label: "Notes", icon: FolderOpen, count: lesson.resources?.length },
    { id: "doubts", label: "Doubts", icon: MessagesSquare },
    { id: "assignment", label: "Submission", icon: ClipboardCheck, count: lessonAssignments.length },
  ];

  return (
    <div className="flex min-h-[calc(100vh-68px)] flex-col lg:flex-row">
      <aside className={`shrink-0 border-line bg-white lg:sticky lg:top-[68px] lg:h-[calc(100vh-68px)] lg:overflow-y-auto lg:border-r ${sidebar ? "block border-b p-5 lg:w-[340px]" : "hidden lg:block lg:w-0 lg:overflow-hidden lg:border-0 lg:p-0"}`}>
        <Link to={`/courses/${course.slug}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-brand-700"><ArrowLeft size={13} /> Course overview</Link>
        <h2 className="mt-3 text-base leading-snug">{course.title}</h2>
        {isLearner && <ProgressBar className="mt-4" percent={progress.percent} label={`${progress.completed} of ${course.lessons.length} complete`} />}
        <div className="mt-6"><SyllabusPath lessons={course.lessons} completedLessonIds={progress.completedLessonIds} currentLessonId={lesson.id} interactive onSelect={goTo} /></div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-4xl px-5 py-7 sm:px-8">
          <div className="mb-5 flex items-center gap-3">
            <button onClick={() => setSidebar((s) => !s)} className="btn btn-secondary btn-sm !px-2.5" aria-label="Toggle syllabus">{sidebar ? <PanelLeftClose size={16} /> : <PanelLeft size={16} />}</button>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-faint">{isQuiz ? "Assessment" : `Lecture ${lesson.order} of ${course.lessons.length}`} · {lesson.duration}</span>
          </div>
          <h1 className="text-2xl sm:text-[30px]">{lesson.title}</h1>
          {!isLearner && <Alert tone="info" className="mt-4">Preview mode — progress, doubts and submissions are for enrolled learners. Answer doubts from the <Link to="/instructor/doubts" className="font-semibold underline">Doubts inbox</Link>.</Alert>}

          <div className="mt-6">
            {isQuiz ? (
              <AssessmentQuiz key={lesson.id} lesson={lesson} onPassed={markComplete} />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-line bg-ink shadow-card">
                {lesson.videoUrl && !videoError ? (
                  <video key={lesson.id} controls preload="metadata" className="aspect-video w-full" src={lesson.videoUrl} onError={() => setVideoError(true)} />
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center px-6 text-center text-white">
                    <PlayCircle size={46} className="mb-3 text-white/70" />
                    <p className="text-sm text-white/85">{videoError ? "This video could not be loaded." : "No video for this lecture."}</p>
                    <p className="mt-1 text-xs text-white/60">Check the Notes tab for the lecture material.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {isQuiz ? (
              <p className={`inline-flex items-center gap-2 text-sm font-semibold ${done ? "text-success-700" : "text-ink-soft"}`} aria-live="polite">{done ? <CheckCircle2 size={17} /> : <Circle size={17} />}{done ? "Assessment passed" : "Pass the quiz to complete this lesson"}</p>
            ) : isLearner ? (
              <Button variant={done ? "secondary" : "primary"} onClick={markComplete} loading={busy} disabled={done} className={done ? "!text-success-700 !border-success-100 !bg-success-50 disabled:!opacity-100" : ""}>
                {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}{done ? "Lecture completed" : "Mark as complete"}
              </Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button variant="secondary" disabled={!prev} onClick={() => prev && goTo(prev)}><ArrowLeft size={15} /> Previous</Button>
              {next ? <Button onClick={async () => { if (isLearner && !done && !isQuiz) await markComplete(); goTo(next); }}>Next <ArrowRight size={15} /></Button>
                : <LinkButton to={`/courses/${course.slug}`} variant="success">Finish <CheckCircle2 size={15} /></LinkButton>}
            </div>
          </div>
          {actionError && <Alert tone="error" className="mt-4">{actionError}</Alert>}

          <Tabs className="mt-10" tabs={tabs} value={tab} onChange={setTab} />
          <div className="py-7">
            {tab === "overview" && (
              <div>
                <h3 className="text-lg">About this lecture</h3>
                <p className="mt-3 whitespace-pre-wrap text-ink-soft">{lesson.content?.trim() || "Your instructor hasn't added a description for this lecture yet."}</p>
              </div>
            )}
            {tab === "notes" && (hasMaterials
              ? <div><h3 className="mb-4 text-lg">Lecture material</h3><AttachmentList items={lesson.resources} /></div>
              : <EmptyState icon={FolderOpen} title="No notes for this lecture" description="PDFs, documents, slides and images shared by your instructor will appear here." />)}
            {tab === "doubts" && (isLearner ? <DoubtsPanel key={lesson.id} course={course} lesson={lesson} /> : <EmptyState icon={MessagesSquare} title="Doubts are answered from your inbox" action={<LinkButton to="/instructor/doubts">Open doubts inbox</LinkButton>} />)}
            {tab === "assignment" && (isLearner ? <AssignmentPanel assignments={lessonAssignments} onChanged={reloadAssignments} /> : <EmptyState icon={ClipboardCheck} title="Manage submissions in the editor" action={<LinkButton to={`/instructor/courses/${course.id}/edit`}>Open course editor</LinkButton>} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
