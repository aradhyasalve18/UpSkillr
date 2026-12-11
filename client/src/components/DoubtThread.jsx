import { useEffect, useRef } from "react";
import { CheckCircle2, EyeOff, Radio, RotateCcw, WifiOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Composer from "./Composer";
import { AttachmentList } from "./uploads";
import { Avatar, StatusBadge, cx } from "./ui";
import { timeAgo } from "../utils/format";

export const STATUS_UI = {
  open: { tone: "warn", label: "Awaiting reply" },
  answered: { tone: "brand", label: "Answered" },
  resolved: { tone: "success", label: "Resolved" },
};

/** Connection indicator for the realtime chat. */
export function LiveBadge({ status }) {
  if (status === "live") return <span className="pill pill-success"><Radio size={13} /> Live</span>;
  if (status === "offline") return <span className="pill pill-warn" title="Reconnecting — messages still refresh automatically"><WifiOff size={13} /> Reconnecting…</span>;
  return <span className="pill pill-muted">Connecting…</span>;
}

function Bubble({ m, viewerIsStaff, userId }) {
  const fromStaff = m.role !== "learner";
  // The server flags `mine`; comparing ids is a second line of defence for non-anonymous authors.
  const mine = Boolean(m.mine || (userId && m.author?._id && String(m.author._id) === String(userId)));
  const anon = m.author.anonymous; // masked for this viewer
  return (
    <div className={cx("flex gap-3", mine && "flex-row-reverse")}>
      <Avatar name={m.author.name} size={34} className={anon ? "!bg-slate-400" : ""} />
      <div className={cx("max-w-[85%] min-w-0", mine && "items-end")}>
        <div className={cx("mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs", mine && "justify-end")}>
          <span className="font-semibold text-ink">{mine ? "You" : m.author.name}</span>
          {fromStaff && <span className="pill pill-brand !py-0.5 !text-[10px]">Instructor</span>}
          {m.anonymous && (viewerIsStaff || mine) && (
            <span className="pill pill-muted !py-0.5 !text-[10px]" title={viewerIsStaff ? "This student chose to appear anonymous to classmates" : "Classmates see you as Anonymous"}>
              <EyeOff size={10} /> {viewerIsStaff ? "Posted anonymously" : "Shown as Anonymous"}
            </span>
          )}
          <span className="text-ink-faint">{timeAgo(m.createdAt)}</span>
        </div>
        <div className={cx("rounded-2xl px-4 py-2.5 text-sm", mine ? "rounded-tr-md bg-brand-600 text-white" : fromStaff ? "rounded-tl-md bg-brand-50 text-ink" : "rounded-tl-md bg-slate-100 text-ink")}>
          {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
          {m.attachments?.length > 0 && (
            <div className={cx("text-ink", m.text && "mt-2.5")}>
              <AttachmentList items={m.attachments} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** A full doubt conversation + reply box. */
export default function DoubtThread({ doubt, onReply, onToggleStatus, viewerIsStaff, canResolve, lessonTitle, className }) {
  const end = useRef(null);
  const { user } = useAuth();
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [doubt.messages.length]);

  const status = STATUS_UI[doubt.status] || STATUS_UI.open;
  const resolved = doubt.status === "resolved";

  return (
    <div className={cx("flex min-h-0 flex-col", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3 text-xs">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {lessonTitle && <span className="pill pill-muted max-w-full truncate">Lecture: {lessonTitle}</span>}
        {doubt.course?.title && <span className="pill pill-muted max-w-full truncate">{doubt.course.title}</span>}
        {canResolve && (
          <button type="button" onClick={() => onToggleStatus(resolved ? "open" : "resolved")} className="btn btn-ghost btn-sm ml-auto">
            {resolved ? <><RotateCcw size={14} /> Reopen</> : <><CheckCircle2 size={14} /> Mark resolved</>}
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto py-5">
        {doubt.messages.map((m) => <Bubble key={m._id} m={m} viewerIsStaff={viewerIsStaff} userId={user?._id || user?.id} />)}
        <div ref={end} />
      </div>

      <Composer
        onSend={onReply}
        rows={2}
        showIdentity={!viewerIsStaff}
        placeholder={viewerIsStaff ? "Write your answer — you can attach slides, PDFs or images…" : "Add a follow-up…"}
        submitLabel={viewerIsStaff ? "Send answer" : "Reply"}
        compact
      />
    </div>
  );
}
