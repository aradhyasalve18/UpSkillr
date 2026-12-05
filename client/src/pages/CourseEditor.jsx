import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ClipboardCheck, Eye, EyeOff, FileCheck2, Info, Link2, ListVideo, Pencil, Plus, Save, Settings2, Trash2, Video } from "lucide-react";
import { assignmentApi, courseApi, lessonApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import { CATEGORIES, HERO_COLORS, LEVELS } from "../constants";
import { errMsg, normalizeCourse } from "../utils/format";
import { AttachmentList, CoverUploader, FileUploader, VideoUploader } from "../components/uploads";
import { Alert, Button, EmptyState, Field, Input, LinkButton, PageHeader, PageLoader, Select, StatusBadge, Tabs, Textarea, cx } from "../components/ui";

const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);

/* ───────────────────────── Details ───────────────────────── */
function DetailsForm({ course, onSaved }) {
  const navigate = useNavigate();
  const [f, setF] = useState({
    title: course?.title || "", tagline: course?.tagline || "", category: course?.category || CATEGORIES[0], level: course?.level || "Beginner",
    outcomes: (course?.outcomes || []).join("\n"), requirements: (course?.requirements || []).join("\n"), heroColor: course?.heroColor || HERO_COLORS[0],
  });
  const [cover, setCover] = useState(course?.coverImage ? { url: course.coverImage, publicId: course.coverPublicId } : null);
  const [state, setState] = useState({ busy: false, error: "", ok: false });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: "", ok: false });
    const body = { title: f.title.trim(), tagline: f.tagline.trim(), category: f.category, level: f.level, heroColor: f.heroColor, outcomes: lines(f.outcomes), requirements: lines(f.requirements), coverImage: cover?.url || "", coverPublicId: cover?.publicId || "" };
    try {
      if (course) {
        await courseApi.update(course.id, body);
        setState({ busy: false, error: "", ok: true });
        onSaved?.();
      } else {
        const created = await courseApi.create(body);
        navigate(`/instructor/courses/${created._id}/edit?tab=lectures`, { replace: true });
      }
    } catch (err) {
      setState({ busy: false, error: errMsg(err), ok: false });
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="card space-y-5 p-6">
        <h2 className="text-lg">Course details</h2>
        <Field label="Course title"><Input required maxLength={120} value={f.title} onChange={set("title")} placeholder="e.g. Systems Design for Backend Engineers" /></Field>
        <Field label="Tagline" hint="One sentence on what a learner will be able to do afterwards."><Input required maxLength={200} value={f.tagline} onChange={set("tagline")} placeholder="Design APIs and databases that survive real traffic" /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category"><Select value={f.category} onChange={set("category")} options={CATEGORIES} /></Field>
          <Field label="Level"><Select value={f.level} onChange={set("level")} options={LEVELS} /></Field>
        </div>
        <Field label="Learning outcomes" hint="One outcome per line."><Textarea value={f.outcomes} onChange={set("outcomes")} rows={4} placeholder={"Design a REST API with sensible resources\nChoose between SQL and NoSQL for a given workload"} /></Field>
        <Field label="Requirements" hint="One per line."><Textarea value={f.requirements} onChange={set("requirements")} rows={3} placeholder="Basic JavaScript" /></Field>
      </div>

      <div className="card space-y-6 p-6">
        <CoverUploader value={cover} onChange={setCover} />
        {!cover && (
          <div>
            <p className="label">No image yet? Pick a cover colour</p>
            <div className="flex flex-wrap gap-2.5">
              {HERO_COLORS.map((c) => (
                <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={f.heroColor === c} onClick={() => setF((x) => ({ ...x, heroColor: c }))} className={cx("h-9 w-9 rounded-full ring-offset-2 transition", f.heroColor === c ? "ring-2 ring-ink" : "hover:scale-110")} style={{ background: c }} />
              ))}
            </div>
            <p className="hint">A clean generated cover is used until you upload an image.</p>
          </div>
        )}
      </div>

      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.ok && <Alert tone="success">Course details saved.</Alert>}
      <Button type="submit" loading={state.busy}><Save size={16} /> {course ? "Save changes" : "Create course & add lectures"}</Button>
    </form>
  );
}

/* ───────────────────────── Lecture editor ───────────────────────── */
function QuizBuilder({ quiz, setQuiz }) {
  const update = (i, patch) => setQuiz(quiz.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  const setOpt = (qi, oi, v) => update(qi, { options: quiz[qi].options.map((o, i) => (i === oi ? v : o)) });
  return (
    <div className="space-y-4">
      <div>
        <p className="label">Quiz questions</p>
        <p className="hint !mt-0">Learners are graded on the server — they never see the answer key. Pass mark: 50%.</p>
      </div>
      {quiz.map((q, qi) => (
        <div key={qi} className="rounded-xl border border-line bg-slate-50/70 p-4">
          <div className="flex items-start gap-2">
            <Input value={q.question} onChange={(e) => update(qi, { question: e.target.value })} placeholder={`Question ${qi + 1}`} />
            <Button type="button" variant="danger" size="sm" onClick={() => setQuiz(quiz.filter((_, i) => i !== qi))} aria-label="Delete question"><Trash2 size={14} /></Button>
          </div>
          <div className="mt-3 space-y-2">
            {q.options.map((o, oi) => (
              <div key={oi} className="flex items-center gap-2.5">
                <input type="radio" name={`correct-${qi}`} checked={q.correctOptionIndex === oi} onChange={() => update(qi, { correctOptionIndex: oi })} aria-label={`Mark option ${oi + 1} correct`} className="h-4 w-4 accent-success-600" />
                <Input value={o} onChange={(e) => setOpt(qi, oi, e.target.value)} placeholder={`Option ${oi + 1}`} />
              </div>
            ))}
          </div>
          <p className="hint">Select the radio button next to the correct answer.</p>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" onClick={() => setQuiz([...quiz, { question: "", options: ["", "", "", ""], correctOptionIndex: 0 }])}><Plus size={14} /> Add question</Button>
    </div>
  );
}

function LectureEditor({ courseId, lesson, onSaved, onCancel }) {
  const [f, setF] = useState({ title: lesson?.title || "", type: lesson?.type || "video", duration: lesson && lesson.duration !== "—" ? lesson.duration : "", content: lesson?.content || "" });
  const [video, setVideo] = useState(lesson?.videoUrl ? { url: lesson.videoUrl, publicId: lesson.videoPublicId } : null);
  const [notes, setNotes] = useState(lesson?.resources || []);
  const [quiz, setQuiz] = useState(lesson?.quiz || []);
  const [linkDraft, setLinkDraft] = useState({ title: "", url: "" });
  const [state, setState] = useState({ busy: false, error: "" });
  const isQuiz = f.type === "assessment";
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  // Files uploaded to Cloudinary have kind; stored notes have `type`. AttachmentList handles both.
  const addLink = () => {
    if (!/^https?:\/\/\S+$/i.test(linkDraft.url.trim())) return setState({ busy: false, error: "Enter a full link starting with http:// or https://" });
    setNotes([...notes, { title: linkDraft.title.trim() || linkDraft.url.trim(), url: linkDraft.url.trim(), type: "link", kind: "link" }]);
    setLinkDraft({ title: "", url: "" });
    setState({ busy: false, error: "" });
  };

  const save = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: "" });
    const body = {
      title: f.title.trim(), type: f.type, duration: f.duration.trim() || "—", content: f.content,
      videoUrl: isQuiz ? "" : video?.url || "", videoPublicId: isQuiz ? "" : video?.publicId || "",
      resources: notes.map((n) => ({ title: n.title || n.name, url: n.url, type: n.type === "link" || n.kind === "link" ? "link" : undefined, format: n.format, bytes: n.bytes, publicId: n.publicId, resourceType: n.resourceType })),
    };
    try {
      let saved;
      if (lesson) {
        saved = await lessonApi.update(lesson._id, { ...body, quiz: isQuiz ? quiz : [] });
      } else {
        saved = await lessonApi.add(courseId, body);
        if (isQuiz && quiz.length) saved = await lessonApi.update(saved._id, { quiz });
      }
      onSaved(saved);
    } catch (err) {
      setState({ busy: false, error: errMsg(err) });
    }
  };

  return (
    <form onSubmit={save} className="space-y-6 rounded-2xl border-2 border-brand-100 bg-white p-6">
      <div className="flex items-center justify-between"><h3 className="text-lg">{lesson ? "Edit lecture" : "New lecture"}</h3><Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button></div>
      <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
        <Field label="Lecture title"><Input required maxLength={150} value={f.title} onChange={set("title")} placeholder="e.g. Handling forms without losing your mind" /></Field>
        <Field label="Type"><Select value={f.type} onChange={set("type")} options={[{ value: "video", label: "Video lecture" }, { value: "assessment", label: "Quiz / assessment" }]} /></Field>
      </div>

      {!isQuiz && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <VideoUploader value={video} onChange={setVideo} onDuration={(d) => setF((x) => ({ ...x, duration: d }))} />
          <Field label="Duration" hint="Filled automatically from the video. You can edit it."><Input maxLength={20} value={f.duration} onChange={set("duration")} placeholder="e.g. 24m or 1h 10m" /></Field>
        </div>
      )}
      {isQuiz && <Field label="Estimated time" className="max-w-xs"><Input maxLength={20} value={f.duration} onChange={set("duration")} placeholder="e.g. 20m" /></Field>}

      <Field label="Lecture description" hint="Shown to learners under the video. Explain what the lecture covers and anything to prepare."><Textarea value={f.content} onChange={set("content")} rows={5} maxLength={20000} placeholder="In this lecture we…" /></Field>

      <div>
        <p className="label">Notes & material</p>
        <p className="hint !mt-0 mb-3">PDFs, Word documents, PowerPoint slides and images. Learners can open or download them.</p>
        <FileUploader purpose="lesson-material" value={notes.filter((n) => n.kind !== "link" && n.type !== "link")} onChange={(files) => setNotes([...notes.filter((n) => n.kind === "link" || n.type === "link"), ...files])} max={10} label="Upload notes" hint="PDF, DOCX, PPTX, images · up to 10 MB each" />
        {notes.some((n) => n.kind === "link" || n.type === "link") && <div className="mt-3"><AttachmentList items={notes.filter((n) => n.kind === "link" || n.type === "link").map((n) => ({ ...n, kind: "link" }))} onRemove={(i) => { const links = notes.filter((n) => n.kind === "link" || n.type === "link"); const target = links[i]; setNotes(notes.filter((n) => n !== target)); }} /></div>}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Input value={linkDraft.title} onChange={(e) => setLinkDraft({ ...linkDraft, title: e.target.value })} placeholder="Link title (optional)" className="sm:max-w-[200px]" />
          <Input value={linkDraft.url} onChange={(e) => setLinkDraft({ ...linkDraft, url: e.target.value })} placeholder="https://… (reference article, repository)" />
          <Button type="button" variant="secondary" onClick={addLink}><Link2 size={15} /> Add link</Button>
        </div>
      </div>

      {isQuiz && <QuizBuilder quiz={quiz} setQuiz={setQuiz} />}
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <div className="flex gap-3"><Button type="submit" loading={state.busy}><Save size={16} /> {lesson ? "Save lecture" : "Add lecture"}</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></div>
    </form>
  );
}

function LecturesTab({ course, reload }) {
  const [editing, setEditing] = useState(null); // lesson | "new" | null
  const [error, setError] = useState("");
  const remove = async (l) => {
    if (!window.confirm(`Delete “${l.title}”? Student progress for this lecture is kept, but the lecture disappears.`)) return;
    try { await lessonApi.remove(l._id); reload(); } catch (e) { setError(errMsg(e)); }
  };
  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {course.lessons.length === 0 && editing !== "new" && <EmptyState icon={ListVideo} title="Add your first lecture" description="Upload a video, write a description and attach notes. You can edit everything later." action={<Button onClick={() => setEditing("new")}><Plus size={16} /> Add lecture</Button>} />}
      {course.lessons.map((l) => editing === l._id ? (
        <LectureEditor key={l._id} courseId={course.id} lesson={l} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      ) : (
        <div key={l._id} className="card flex items-center gap-4 p-4">
          <span className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", l.type === "assessment" ? "bg-accent-50 text-accent-700" : "bg-brand-50 text-brand-600")}>{l.type === "assessment" ? <FileCheck2 size={20} /> : <Video size={20} />}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-faint">{l.type === "assessment" ? "Assessment" : `Lecture ${l.order}`} · {l.duration}</p>
            <p className="truncate font-semibold">{l.title}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-faint">
              {l.type === "video" && <span className={l.videoUrl ? "text-success-700" : "text-accent-700"}>{l.videoUrl ? "Video uploaded" : "No video yet"}</span>}
              <span>{l.resources?.length || 0} notes</span>
              {l.type === "assessment" && <span>{l.quiz?.length || 0} questions</span>}
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setEditing(l._id)}><Pencil size={14} /> Edit</Button>
          <Button size="sm" variant="danger" onClick={() => remove(l)} aria-label={`Delete ${l.title}`}><Trash2 size={14} /></Button>
        </div>
      ))}
      {editing === "new" && <LectureEditor courseId={course.id} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {(course.lessons.length > 0 || editing === "new") && editing !== "new" && <Button variant="secondary" onClick={() => setEditing("new")}><Plus size={16} /> Add lecture</Button>}
    </div>
  );
}

/* ───────────────────────── Assignments ───────────────────────── */
function AssignmentEditor({ course, assignment, defaultLesson, onSaved, onCancel }) {
  const [f, setF] = useState({ lesson: assignment?.lesson || defaultLesson || course.lessons[0]?._id, title: assignment?.title || "", kind: assignment?.kind || "assignment", instructions: assignment?.instructions || "", dueInHours: assignment?.dueInHours ?? 24, allowLate: assignment?.allowLate ?? true, maxPoints: assignment?.maxPoints ?? 100 });
  const [files, setFiles] = useState(assignment?.attachments || []);
  const [links, setLinks] = useState(assignment?.links || []);
  const [linkUrl, setLinkUrl] = useState("");
  const [state, setState] = useState({ busy: false, error: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const addLink = () => {
    if (!/^https?:\/\/\S+$/i.test(linkUrl.trim())) return setState({ busy: false, error: "Enter a full link starting with http:// or https://" });
    setLinks([...links, { title: linkUrl.trim().replace(/^https?:\/\//, "").slice(0, 60), url: linkUrl.trim() }]);
    setLinkUrl("");
    setState({ busy: false, error: "" });
  };

  const save = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: "" });
    const body = { title: f.title, kind: f.kind, instructions: f.instructions, dueInHours: Number(f.dueInHours), allowLate: f.allowLate, maxPoints: Number(f.maxPoints), attachments: files, links };
    try {
      assignment ? await assignmentApi.update(assignment._id, body) : await assignmentApi.create(f.lesson, body);
      onSaved();
    } catch (err) {
      setState({ busy: false, error: errMsg(err) });
    }
  };

  return (
    <form onSubmit={save} className="space-y-5 rounded-2xl border-2 border-brand-100 bg-white p-6">
      <h3 className="text-lg">{assignment ? "Edit submission task" : "New submission task"}</h3>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Lecture"><Select value={f.lesson} onChange={set("lesson")} disabled={Boolean(assignment)} options={course.lessons.map((l) => ({ value: l._id, label: `${l.order}. ${l.title}` }))} /></Field>
        <Field label="Type"><Select value={f.kind} onChange={set("kind")} options={[{ value: "assignment", label: "Assignment" }, { value: "quiz", label: "Quiz (file / link based)" }, { value: "project", label: "Project" }, { value: "reading", label: "Reading task" }]} /></Field>
      </div>
      <Field label="Title"><Input required value={f.title} onChange={set("title")} maxLength={150} placeholder="e.g. Refactor a component tree" /></Field>
      <Field label="Instructions"><Textarea value={f.instructions} onChange={set("instructions")} rows={4} placeholder="What should students submit, and how will you assess it?" /></Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Deadline" hint="Counted from the moment a student completes the lecture.">
          <Select value={String(f.dueInHours)} onChange={set("dueInHours")} options={[{ value: "24", label: "Within 24 hours" }, { value: "48", label: "Within 48 hours" }, { value: "72", label: "Within 3 days" }, { value: "168", label: "Within 1 week" }, { value: "0", label: "No deadline" }]} />
        </Field>
        <Field label="Maximum points"><Input type="number" min={1} max={1000} value={f.maxPoints} onChange={set("maxPoints")} /></Field>
        <Field label="Late submissions"><Select value={f.allowLate ? "yes" : "no"} onChange={(e) => setF((x) => ({ ...x, allowLate: e.target.value === "yes" }))} options={[{ value: "yes", label: "Allowed (marked late)" }, { value: "no", label: "Not allowed" }]} /></Field>
      </div>
      <div>
        <p className="label">Share files with students <span className="font-normal text-ink-faint">(question paper, template, dataset …)</span></p>
        <FileUploader purpose="assignment-file" value={files} onChange={setFiles} max={10} compact label="Upload files" hint="PDF, DOCX, PPTX, images · up to 10 MB each" />
        {links.length > 0 && <div className="mt-3"><AttachmentList items={links.map((l) => ({ ...l, kind: "link" }))} onRemove={(i) => setLinks(links.filter((_, idx) => idx !== i))} /></div>}
        <div className="mt-3 flex gap-2"><Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://… reference link" /><Button type="button" variant="secondary" onClick={addLink}><Link2 size={15} /> Add link</Button></div>
      </div>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <div className="flex gap-3"><Button type="submit" loading={state.busy}><Save size={16} /> Save</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></div>
    </form>
  );
}

function AssignmentsTab({ course }) {
  const { data, reload } = useFetch(() => assignmentApi.forCourse(course.id), [course.id, course.lessons.length]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const list = data || [];
  const titleOf = Object.fromEntries(course.lessons.map((l) => [l._id, `${l.order}. ${l.title}`]));

  if (course.lessons.length === 0) return <EmptyState icon={ClipboardCheck} title="Add a lecture first" description="Submission tasks are attached to a lecture." />;
  const remove = async (a) => {
    if (!window.confirm(`Delete “${a.title}” and all ${a.submissionCount} submissions?`)) return;
    try { await assignmentApi.remove(a._id); reload(); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div className="space-y-4">
      <Alert tone="info">Students can submit once they complete the lecture. Their deadline starts at that moment (for example “within 24 hours”). Quizzes with auto-graded questions are created inside a lecture of type <b>Quiz / assessment</b>.</Alert>
      {error && <Alert tone="error">{error}</Alert>}
      {list.map((a) => editing === a._id ? <AssignmentEditor key={a._id} course={course} assignment={a} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} /> : (
        <div key={a._id} className="card flex flex-wrap items-center gap-4 p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><ClipboardCheck size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{a.title}</p>
            <p className="text-xs text-ink-faint">{titleOf[a.lesson] || "Lecture"} · {a.dueInHours ? `due ${a.dueInHours} h after lecture` : "no deadline"} · {a.maxPoints} pts</p>
            <p className="mt-0.5 text-xs text-ink-soft">{a.submissionCount} submitted · {a.gradedCount} graded</p>
          </div>
          <LinkButton size="sm" variant="secondary" to={`/instructor/submissions?assignment=${a._id}`}>Submissions</LinkButton>
          <Button size="sm" variant="secondary" onClick={() => setEditing(a._id)}><Pencil size={14} /> Edit</Button>
          <Button size="sm" variant="danger" onClick={() => remove(a)} aria-label="Delete"><Trash2 size={14} /></Button>
        </div>
      ))}
      {editing === "new" ? <AssignmentEditor course={course} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} /> : <Button onClick={() => setEditing("new")}><Plus size={16} /> Add submission task</Button>}
    </div>
  );
}

/* ───────────────────────── Page ───────────────────────── */
export default function CourseEditor() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "details";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { data: course, loading, error: loadError, reload } = useFetch(async () => {
    const mine = await courseApi.mine();
    const found = mine.find((c) => c._id === id);
    if (!found) throw new Error("Course not found");
    return normalizeCourse(await courseApi.detail(found.slug));
  }, [id], { enabled: Boolean(id) });

  if (!id) {
    return (
      <div className="container-page max-w-3xl py-10">
        <Link to="/instructor" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand-700"><ArrowLeft size={14} /> Dashboard</Link>
        <PageHeader eyebrow="New course" title="Create a course" description="Start with the basics and a cover image. You'll add lectures next." />
        <div className="mt-8"><DetailsForm /></div>
      </div>
    );
  }
  if (loading && !course) return <PageLoader label="Loading your course…" />;
  if (loadError || !course) return <div className="container-page max-w-lg py-24 text-center"><h1 className="text-2xl">Course not found</h1><p className="mt-2 text-sm text-ink-soft">{loadError}</p><LinkButton to="/instructor" className="mt-6">Back to dashboard</LinkButton></div>;

  const togglePublish = async () => {
    setBusy(true); setError("");
    try { await courseApi.publish(course.id); await reload(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  const published = course.status === "published";

  return (
    <div className="container-page max-w-5xl py-10">
      <Link to="/instructor?tab=courses" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand-700"><ArrowLeft size={14} /> My courses</Link>
      <PageHeader eyebrow="Course editor" title={course.title}
        description={<span className="inline-flex flex-wrap items-center gap-3"><StatusBadge tone={published ? "success" : "muted"}>{published ? "Published" : "Draft"}</StatusBadge><span>{course.lessons.length} lectures · {course.duration}</span></span>}
        actions={<><LinkButton to={`/courses/${course.slug}`} variant="secondary"><Eye size={16} /> Preview</LinkButton><Button onClick={togglePublish} loading={busy} variant={published ? "secondary" : "success"}>{published ? <><EyeOff size={16} /> Unpublish</> : "Publish course"}</Button></>} />
      {error && <Alert tone="error" className="mt-5">{error}</Alert>}
      {!published && <Alert tone="info" className="mt-5"><span className="inline-flex items-center gap-2"><Info size={15} /> Add at least one lecture, then publish to make this course visible to learners. You can keep editing after publishing.</span></Alert>}

      <Tabs className="mt-8" value={tab} onChange={(t) => setParams({ tab: t })} tabs={[{ id: "details", label: "Details & cover", icon: Settings2 }, { id: "lectures", label: "Lectures", icon: ListVideo, count: course.lessons.length }, { id: "assignments", label: "Submissions", icon: ClipboardCheck }]} />
      <div className="mt-8">
        {tab === "details" && <DetailsForm key={course.updatedAt} course={course} onSaved={reload} />}
        {tab === "lectures" && <LecturesTab course={course} reload={reload} />}
        {tab === "assignments" && <AssignmentsTab course={course} />}
      </div>
    </div>
  );
}
