import { useCallback, useMemo, useState } from "react";
import { EyeOff, MessagesSquare } from "lucide-react";
import { doubtApi, instructorApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import useLiveDoubts from "../hooks/useLiveDoubts";
import DoubtThread, { LiveBadge, STATUS_UI } from "../components/DoubtThread";
import { Avatar, EmptyState, PageHeader, PageLoader, Select, StatusBadge, cx } from "../components/ui";
import { timeAgo } from "../utils/format";

const FILTERS = [["all", "All"], ["open", "Awaiting reply"], ["answered", "Answered"], ["resolved", "Resolved"]];

export default function InstructorDoubts() {
  const [status, setStatus] = useState("open");
  const [courseId, setCourseId] = useState("");
  const [selected, setSelected] = useState(null);
  const [flash, setFlash] = useState(null);
  const { data, loading, setData, refresh } = useFetch(() => instructorApi.doubts(), []);
  const doubts = data || [];

  // Live: new doubts and replies appear instantly for every course this instructor teaches.
  const upsert = useCallback((d, event) => {
    setData((list) => {
      const rest = (list || []).filter((x) => x._id !== d._id);
      return [d, ...rest].sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));
    });
    if (event === "doubt:new") { setFlash(d._id); setTimeout(() => setFlash(null), 4000); }
  }, [setData]);
  const live = useLiveDoubts({ inbox: true, onResync: refresh }, upsert);

  const courses = useMemo(() => {
    const m = new Map();
    doubts.forEach((d) => d.course?._id && m.set(d.course._id, d.course.title));
    return [...m].map(([value, label]) => ({ value, label }));
  }, [doubts]);

  const visible = doubts.filter((d) => (status === "all" || d.status === status) && (!courseId || d.course?._id === courseId));
  const current = doubts.find((d) => d._id === selected) || null;
  const counts = Object.fromEntries(FILTERS.map(([id]) => [id, id === "all" ? doubts.length : doubts.filter((d) => d.status === id).length]));

  return (
    <div className="container-page py-10">
      <PageHeader eyebrow="Doubts inbox" title="Student doubts" description="Everything your students ask, live. You always see who asked — even when they've chosen to appear anonymous to classmates."
        actions={<LiveBadge status={live} />} />

      <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="card flex max-h-[calc(100vh-220px)] min-h-[520px] flex-col overflow-hidden">
          <div className="space-y-3 border-b border-line p-4">
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map(([id, label]) => (
                <button key={id} onClick={() => setStatus(id)} className={cx("rounded-full px-3 py-1.5 text-xs font-semibold transition", status === id ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-soft hover:bg-slate-200")}>{label} <span className="opacity-70">{counts[id]}</span></button>
              ))}
            </div>
            {courses.length > 1 && <Select aria-label="Filter by course" value={courseId} onChange={(e) => setCourseId(e.target.value)} options={[{ value: "", label: "All courses" }, ...courses]} className="!py-2 text-[13px]" />}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? <PageLoader /> : visible.length === 0 ? (
              <div className="p-6"><EmptyState icon={MessagesSquare} title="Nothing here" description="New doubts appear instantly." className="!border-0 !py-8" /></div>
            ) : (
              <ul className="divide-y divide-line">
                {visible.map((d) => {
                  const st = STATUS_UI[d.status];
                  return (
                    <li key={d._id}>
                      <button onClick={() => setSelected(d._id)} className={cx("flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-50", selected === d._id && "bg-brand-50/60", flash === d._id && "animate-fade-up bg-accent-50")}>
                        <Avatar name={d.asker.name} src={null} size={38} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2"><p className="flex items-center gap-1.5 truncate text-sm font-bold">{d.asker.name}{d.messages[0]?.anonymous && <EyeOff size={12} className="shrink-0 text-ink-faint" aria-label="Posted anonymously" />}</p><span className="shrink-0 text-[11px] text-ink-faint">{timeAgo(d.lastActivityAt)}</span></div>
                          <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-soft">{d.title}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge tone={st.tone}>{st.label}</StatusBadge><span className="truncate text-[11px] text-ink-faint">{d.course?.title}</span></div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="card flex max-h-[calc(100vh-220px)] min-h-[520px] flex-col p-5">
          {!current ? (
            <div className="m-auto text-center"><span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><MessagesSquare size={26} /></span><p className="font-bold">Select a doubt to read and reply</p><p className="mt-1 text-sm text-ink-soft">Replies are visible to the whole class, so common questions only need answering once.</p></div>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-3">
                <Avatar name={current.asker.name} size={40} />
                <div className="min-w-0"><p className="truncate font-bold">{current.asker.name}</p><p className="truncate text-xs text-ink-faint">{current.messages[0]?.anonymous ? "Appears as “Anonymous” to other students" : "Visible to classmates by name"}</p></div>
              </div>
              <DoubtThread key={current._id} doubt={current} viewerIsStaff canResolve lessonTitle={current.lesson?.title} className="min-h-0 flex-1"
                onReply={async (b) => upsert(await doubtApi.reply(current._id, b))} onToggleStatus={async (s) => upsert(await doubtApi.setStatus(current._id, s))} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
