import { Check, FileCheck2, Lock, PlayCircle } from "lucide-react";
import { cx } from "./ui";

/**
 * Ordered lecture list with a connecting line: completed (green tick), current (blue ring), upcoming.
 * `interactive` makes each row clickable (enrolled learners). Locked rows show a padlock.
 */
export default function SyllabusPath({ lessons, completedLessonIds = [], currentLessonId, onSelect, interactive = false }) {
  const firstIncomplete = lessons.find((l) => !completedLessonIds.includes(l.id))?.id;

  return (
    <ol>
      {lessons.map((lesson, idx) => {
        const done = completedLessonIds.includes(lesson.id);
        const current = (currentLessonId || firstIncomplete) === lesson.id;
        const isQuiz = lesson.type === "assessment";
        const Row = interactive ? "button" : "div";
        const last = idx === lessons.length - 1;

        return (
          <li key={lesson.id} className="relative flex gap-3.5">
            {!last && <span aria-hidden="true" className={cx("absolute left-[15px] top-9 h-[calc(100%-20px)] w-0.5 rounded", done ? "bg-success-500/40" : "bg-line")} />}
            <span
              aria-hidden="true"
              className={cx(
                "z-10 mt-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition",
                done && "border-success-500 bg-success-500 text-white",
                !done && current && "border-brand-600 bg-white text-brand-600 ring-4 ring-brand-500/15",
                !done && !current && "border-line-strong bg-white text-ink-faint"
              )}
            >
              {done ? <Check size={15} strokeWidth={3} /> : isQuiz ? <FileCheck2 size={14} /> : interactive ? <PlayCircle size={15} /> : <Lock size={12} />}
            </span>

            <Row
              {...(interactive ? { type: "button", onClick: () => onSelect?.(lesson), "aria-current": current ? "step" : undefined } : {})}
              className={cx("mb-1 flex min-w-0 flex-1 items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left", interactive && "transition hover:bg-slate-50", current && interactive && "bg-brand-50/70")}
            >
              <span className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-ink-faint">{isQuiz ? "Assessment" : `Lecture ${lesson.order}`}</span>
                <span className={cx("block text-sm font-semibold leading-snug", current && interactive ? "text-brand-700" : "text-ink")}>{lesson.title}</span>
              </span>
              <span className="mt-4 shrink-0 text-xs font-medium tabular-nums text-ink-faint">{lesson.duration}</span>
            </Row>
          </li>
        );
      })}
    </ol>
  );
}
