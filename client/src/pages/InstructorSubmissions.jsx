import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, ClipboardCheck, Clock, Link2 } from "lucide-react";
import { assignmentApi, instructorApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import { AttachmentList } from "../components/uploads";
import { Alert, Avatar, Button, EmptyState, Input, PageHeader, PageLoader, StatusBadge, Textarea, cx } from "../components/ui";
import { errMsg, formatDateTime } from "../utils/format";

function GradeBox({ s, onGraded }) {
  const [grade, setGrade] = useState(s.grade ?? "");
  const [feedback, setFeedback] = useState(s.feedback || "");
  const [state, setState] = useState({ busy: false, error: "" });
  const max = s.assignment?.maxPoints || 100;
  const save = async () => {
    setState({ busy: true, error: "" });
    try { onGraded(await assignmentApi.grade(s._id, { grade, feedback })); setState({ busy: false, error: "" }); }
    catch (e) { setState({ busy: false, error: errMsg(e) }); }
  };
  return (
    <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[140px_1fr_auto] sm:items-end">
      <div><label className="label">Grade (out of {max})</label><Input type="number" min={0} max={max} value={grade} onChange={(e) => setGrade(e.target.value)} /></div>
      <div><label className="label">Feedback</label><Textarea rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What went well, what to improve" /></div>
      <Button onClick={save} loading={state.busy} disabled={grade === ""}>{s.status === "graded" ? "Update grade" : "Save grade"}</Button>
      {state.error && <div className="sm:col-span-3"><Alert tone="error">{state.error}</Alert></div>}
    </div>
  );
}

export default function InstructorSubmissions() {
  const [params] = useSearchParams();
  const focus = params.get("assignment");
  const [status, setStatus] = useState("submitted");
  const { data, loading, setData } = useFetch(() => instructorApi.submissions(), []);
  const all = data || [];
  const list = all.filter((s) => (status === "all" || s.status === status) && (!focus || s.assignment?._id === focus));
  const replace = (u) => setData((l) => l.map((x) => (x._id === u._id ? { ...x, ...u } : x)));

  return (
    <div className="container-page max-w-5xl py-10">
      <PageHeader eyebrow="Submissions" title="Student work" description="Review what learners submitted, grade it and leave feedback. Deadlines are counted from when each student finished the lecture." />
      <div className="mt-6 flex gap-2">
        {[["submitted", "To grade"], ["graded", "Graded"], ["all", "All"]].map(([id, l]) => (
          <button key={id} onClick={() => setStatus(id)} className={cx("rounded-full px-4 py-2 text-sm font-semibold transition", status === id ? "bg-brand-600 text-white" : "bg-white text-ink-soft ring-1 ring-line hover:bg-slate-50")}>{l} <span className="opacity-70">{id === "all" ? all.length : all.filter((s) => s.status === id).length}</span></button>
        ))}
      </div>
      <div className="mt-6 space-y-5">
        {loading ? <PageLoader /> : list.length === 0 ? <EmptyState icon={ClipboardCheck} title={status === "submitted" ? "Nothing waiting to be graded" : "No submissions"} description="Student work shows up here as soon as it's submitted." /> : list.map((s) => (
          <article key={s._id} className="card p-5">
            <div className="flex flex-wrap items-start gap-4">
              <Avatar name={s.student?.name || "?"} src={s.student?.profile?.avatarUrl} size={42} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">{s.student?.name || "Deleted user"} <span className="font-normal text-ink-faint">· {s.student?.email}</span></p>
                <p className="text-sm text-ink-soft">{s.assignment?.title} <span className="text-ink-faint">— {s.course?.title}, {s.lesson?.title}</span></p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-faint"><Clock size={12} /> Submitted {formatDateTime(s.submittedAt)}</p>
              </div>
              <div className="flex gap-2">{s.late && <StatusBadge tone="danger">Late</StatusBadge>}{s.status === "graded" ? <StatusBadge tone="success"><CheckCircle2 size={12} /> {s.grade}/{s.assignment?.maxPoints}</StatusBadge> : <StatusBadge tone="warn">To grade</StatusBadge>}</div>
            </div>
            {s.note && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-ink-soft">{s.note}</p>}
            {(s.files?.length > 0 || s.links?.length > 0) && <div className="mt-4"><AttachmentList items={[...s.files, ...(s.links || []).map((l) => ({ ...l, kind: "link" }))]} /></div>}
            {!s.files?.length && !s.links?.length && !s.note && <p className="mt-4 flex items-center gap-2 text-sm text-ink-faint"><Link2 size={14} /> Empty submission</p>}
            <GradeBox s={s} onGraded={replace} />
          </article>
        ))}
      </div>
    </div>
  );
}
