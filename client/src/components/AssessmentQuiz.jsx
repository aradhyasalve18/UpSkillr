import { useState } from "react";
import { CheckCircle2, FileCheck2, RotateCcw, XCircle } from "lucide-react";
import { lessonApi } from "../services/api";
import { Alert, Button, EmptyState, cx } from "./ui";
import { errMsg } from "../utils/format";

/** Multiple-choice quiz. Answers are graded on the server, so the key never reaches the browser. */
export default function AssessmentQuiz({ lesson, onPassed }) {
  const questions = lesson.quiz || [];
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [state, setState] = useState({ busy: false, error: "" });

  if (!questions.length) {
    return <EmptyState icon={FileCheck2} title="Quiz coming soon" description="Your instructor hasn't added questions to this assessment yet." />;
  }

  const allAnswered = questions.every((_, i) => answers[i] != null);

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: "" });
    try {
      const res = await lessonApi.gradeQuiz(lesson.id, questions.map((_, i) => answers[i]));
      setResult(res);
      if (res.passed) onPassed?.(res);
    } catch (err) {
      setState({ busy: false, error: errMsg(err) });
      return;
    }
    setState({ busy: false, error: "" });
  };

  if (result) {
    return (
      <div className={cx("rounded-2xl border p-6", result.passed ? "border-success-100 bg-success-50" : "border-accent-100 bg-accent-50")} aria-live="polite">
        {result.passed ? <CheckCircle2 size={30} className="text-success-700" /> : <XCircle size={30} className="text-accent-700" />}
        <h3 className="mt-3 text-xl">{result.passed ? "Assessment passed" : "Not quite there yet"}</h3>
        <p className="mt-1 text-sm text-ink-soft">You answered {result.score} of {result.total} correctly{result.passed ? "." : " — you need at least half to pass."}</p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => { setAnswers({}); setResult(null); }}><RotateCcw size={14} /> Retake quiz</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {questions.map((q, qi) => (
        <fieldset key={qi} className="card p-5">
          <legend className="sr-only">Question {qi + 1}</legend>
          <p className="text-sm font-bold text-ink"><span className="mr-2 text-brand-600">{qi + 1}.</span>{q.question}</p>
          <div className="mt-3 space-y-2">
            {q.options.map((opt, oi) => (
              <label key={oi} className={cx("flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition", answers[qi] === oi ? "border-brand-500 bg-brand-50" : "border-line hover:bg-slate-50")}>
                <input type="radio" name={`q-${qi}`} checked={answers[qi] === oi} onChange={() => setAnswers({ ...answers, [qi]: oi })} className="mt-0.5 h-4 w-4 accent-brand-600" />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <Button type="submit" disabled={!allAnswered} loading={state.busy}>Submit assessment</Button>
    </form>
  );
}
