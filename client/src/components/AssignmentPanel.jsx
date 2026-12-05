import { useState } from "react";
import { CheckCircle2, ClipboardCheck, Clock, Link2, Lock, Plus, Send, Trash2 } from "lucide-react";
import { assignmentApi } from "../services/api";
import { AttachmentList, FileUploader } from "./uploads";
import { Alert, Button, EmptyState, Input, StatusBadge, Textarea } from "./ui";
import { errMsg, formatDateTime, timeLeft } from "../utils/format";

const KIND = { assignment: "Assignment", quiz: "Quiz", project: "Project", reading: "Reading task" };

function SubmissionForm({ assignment, onDone }) {
  const sub = assignment.submission;
  const [files, setFiles] = useState(sub?.files || []);
  const [links, setLinks] = useState(sub?.links?.length ? sub.links : []);
  const [linkDraft, setLinkDraft] = useState("");
  const [note, setNote] = useState(sub?.note || "");
  const [state, setState] = useState({ busy: false, error: "", ok: false });

  const addLink = () => {
    const url = linkDraft.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return setState({ busy: false, ok: false, error: "Enter a full link starting with http:// or https://" });
    setLinks([...links, { title: url.replace(/^https?:\/\//, "").slice(0, 60), url }]);
    setLinkDraft("");
    setState({ busy: false, ok: false, error: "" });
  };

  const submit = async () => {
    setState({ busy: true, error: "", ok: false });
    try {
      const saved = await assignmentApi.submit(assignment._id, { files, links, note });
      setState({ busy: false, error: "", ok: true });
      onDone(saved);
    } catch (err) {
      setState({ busy: false, error: errMsg(err), ok: false });
    }
  };

  return (
    <div className="space-y-4 rounded-xl bg-slate-50 p-4">
      <p className="text-sm font-bold text-ink">{sub ? "Update your submission" : "Your submission"}</p>
      <FileUploader purpose="submission" value={files} onChange={setFiles} max={5} label="Upload your files" hint="PDF, Word, PowerPoint, images or a ZIP · up to 10 MB each" compact />
      <div>
        <label className="label">Links <span className="font-normal text-ink-faint">(GitHub, Drive, Figma …)</span></label>
        {links.length > 0 && (
          <ul className="mb-2 space-y-1.5">
            {links.map((l, i) => (
              <li key={l.url} className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                <Link2 size={14} className="shrink-0 text-brand-600" /><a href={l.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-brand-700 hover:underline">{l.url}</a>
                <button type="button" onClick={() => setLinks(links.filter((_, idx) => idx !== i))} aria-label="Remove link" className="text-ink-faint hover:text-error"><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <Input value={linkDraft} onChange={(e) => setLinkDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLink())} placeholder="https://github.com/your-name/your-project" />
          <Button type="button" variant="secondary" onClick={addLink}><Plus size={15} /> Add</Button>
        </div>
      </div>
      <div>
        <label className="label" htmlFor={`note-${assignment._id}`}>Note to instructor <span className="font-normal text-ink-faint">(optional)</span></label>
        <Textarea id={`note-${assignment._id}`} rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder="Anything your instructor should know about your work" />
      </div>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.ok && <Alert tone="success">Submitted. You can update it until it's graded.</Alert>}
      <Button onClick={submit} loading={state.busy}><Send size={15} /> {sub ? "Update submission" : "Submit"}</Button>
    </div>
  );
}

function AssignmentCard({ a, onChanged }) {
  const sub = a.submission;
  const left = timeLeft(a.deadlineAt);
  const lateLocked = left?.overdue && !a.allowLate;
  const graded = sub?.status === "graded";

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="pill pill-brand mb-2">{KIND[a.kind] || "Assignment"}</span>
          <h3 className="text-lg">{a.title}</h3>
        </div>
        {graded ? <StatusBadge tone="success">Graded</StatusBadge> : sub ? <StatusBadge tone="brand">{sub.late ? "Submitted late" : "Submitted"}</StatusBadge> : <StatusBadge tone="warn">Not submitted</StatusBadge>}
      </div>

      {a.instructions && <p className="mt-3 whitespace-pre-wrap text-sm text-ink-soft">{a.instructions}</p>}
      {(a.attachments?.length > 0 || a.links?.length > 0) && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-faint">Shared by your instructor</p>
          <AttachmentList items={[...a.attachments, ...(a.links || []).map((l) => ({ ...l, kind: "link" }))]} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
        <span className="inline-flex items-center gap-1.5"><Clock size={15} />{a.dueInHours > 0 ? `Due ${a.dueInHours} h after you finish the lecture` : "No deadline"}</span>
        <span>{a.maxPoints} points</span>
      </div>

      {!a.unlocked ? (
        <Alert tone="info" className="mt-4"><span className="inline-flex items-center gap-1.5"><Lock size={14} /> Mark this lecture as complete to unlock the submission{a.dueInHours > 0 ? ` — your ${a.dueInHours}-hour window starts then.` : "."}</span></Alert>
      ) : (
        <>
          {a.deadlineAt && !graded && (
            <Alert tone={left.overdue ? (a.allowLate ? "warn" : "error") : "success"} className="mt-4">
              {left.overdue
                ? a.allowLate ? `Deadline passed ${left.text} ago — late submissions are accepted but will be marked late.` : `Deadline passed ${left.text} ago. Submissions are closed.`
                : `Due ${formatDateTime(a.deadlineAt)} · ${left.text} left`}
            </Alert>
          )}
          {graded ? (
            <div className="mt-4 rounded-xl bg-success-50 p-4">
              <p className="flex items-center gap-2 font-bold text-success-700"><CheckCircle2 size={18} /> {sub.grade} / {a.maxPoints}</p>
              {sub.feedback && <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{sub.feedback}</p>}
              <div className="mt-3"><AttachmentList items={[...sub.files, ...(sub.links || []).map((l) => ({ ...l, kind: "link" }))]} /></div>
            </div>
          ) : lateLocked ? null : (
            <div className="mt-4"><SubmissionForm assignment={a} onDone={onChanged} /></div>
          )}
          {sub && !graded && lateLocked && (
            <div className="mt-4"><AttachmentList items={[...sub.files, ...(sub.links || []).map((l) => ({ ...l, kind: "link" }))]} /></div>
          )}
        </>
      )}
    </article>
  );
}

export default function AssignmentPanel({ assignments, onChanged }) {
  if (!assignments.length) {
    return <EmptyState icon={ClipboardCheck} title="No submission for this lecture" description="When your instructor adds an assignment or quiz to this lecture, it will appear here." />;
  }
  return <div className="space-y-5">{assignments.map((a) => <AssignmentCard key={a._id} a={a} onChanged={onChanged} />)}</div>;
}
