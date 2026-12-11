import { useCallback, useMemo, useState } from "react";
import { ChevronDown, EyeOff, MessageCircleQuestion, MessagesSquare } from "lucide-react";
import { doubtApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import useLiveDoubts from "../hooks/useLiveDoubts";
import Composer from "./Composer";
import DoubtThread, { LiveBadge, STATUS_UI } from "./DoubtThread";
import { Avatar, EmptyState, Skeleton, StatusBadge, cx } from "./ui";
import { timeAgo } from "../utils/format";

/** Shared doubt board for a course (learner side). Live via Socket.io. */
export default function DoubtsPanel({ course, lesson }) {
  const [scope, setScope] = useState("lecture");
  const [openId, setOpenId] = useState(null);
  const { data, loading, setData, refresh } = useFetch(() => doubtApi.list(course.id), [course.id]);
  const doubts = data || [];

  const upsert = useCallback((d) => {
    setData((list) => {
      const rest = (list || []).filter((x) => x._id !== d._id);
      return [d, ...rest].sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));
    });
  }, [setData]);

  const status = useLiveDoubts({ courseId: course.id, onResync: refresh }, upsert);

  const lessonTitle = useMemo(() => Object.fromEntries(course.lessons.map((l) => [l.id, l.title])), [course.lessons]);
  const visible = doubts.filter((d) => scope === "all" || (d.lesson && (d.lesson._id || d.lesson) === lesson.id));
  const lectureCount = doubts.filter((d) => d.lesson && (d.lesson._id || d.lesson) === lesson.id).length;

  const ask = async ({ text, attachments, anonymous }) => {
    const created = await doubtApi.create(course.id, { text, attachments, anonymous, lessonId: lesson.id });
    upsert(created);
    setOpenId(created._id);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="flex items-center gap-2 text-lg"><MessageCircleQuestion size={19} className="text-brand-600" /> Ask about this lecture</h3>
        <p className="mb-3 mt-1 text-sm text-ink-soft">Your instructor and classmates see questions here live. Choose “Anonymous” if you'd rather not show your name — only your instructor can see who asked.</p>
        <Composer onSend={ask} showIdentity rows={3} placeholder="What are you stuck on? Add screenshots or files if it helps." submitLabel="Post doubt" />
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-3 text-lg">Discussion <LiveBadge status={status} /></h3>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-[13px] font-semibold">
            {[["lecture", `This lecture (${lectureCount})`], ["all", `All (${doubts.length})`]].map(([id, label]) => (
              <button key={id} onClick={() => setScope(id)} className={cx("rounded-lg px-3 py-1.5 transition", scope === id ? "bg-white text-ink shadow-sm" : "text-ink-soft hover:text-ink")}>{label}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
        ) : visible.length === 0 ? (
          <EmptyState icon={MessagesSquare} title="No doubts here yet" description="Be the first to ask — common questions get answered once for everyone." />
        ) : (
          <ul className="space-y-3">
            {visible.map((d) => {
              const open = openId === d._id;
              const st = STATUS_UI[d.status] || STATUS_UI.open;
              return (
                <li key={d._id} className="card overflow-hidden">
                  <button onClick={() => setOpenId(open ? null : d._id)} aria-expanded={open} className="flex w-full items-start gap-3 p-4 text-left hover:bg-slate-50/70">
                    <Avatar name={d.asker.name} size={36} className={d.asker.anonymous ? "!bg-slate-400" : ""} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-semibold text-ink">{d.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-faint">
                        <span className="inline-flex items-center gap-1 font-medium text-ink-soft">{d.asker.anonymous && <EyeOff size={11} />}{d.mine ? "You" : d.asker.name}</span>
                        <span>· {timeAgo(d.lastActivityAt)}</span>
                        <span>· {d.messages.length - 1} {d.messages.length === 2 ? "reply" : "replies"}</span>
                        {d.lesson && <span className="truncate">· {lessonTitle[d.lesson._id || d.lesson] || "Lecture"}</span>}
                      </p>
                    </div>
                    <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                    <ChevronDown size={18} className={cx("mt-1 shrink-0 text-ink-faint transition", open && "rotate-180")} />
                  </button>
                  {open && (
                    <div className="border-t border-line bg-white p-4">
                      <DoubtThread
                        doubt={d}
                        viewerIsStaff={false}
                        canResolve={d.mine}
                        onReply={async (body) => upsert(await doubtApi.reply(d._id, body))}
                        onToggleStatus={async (s) => upsert(await doubtApi.setStatus(d._id, s))}
                        className="max-h-[560px]"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
