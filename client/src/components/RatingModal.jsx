import { useState } from "react";
import { Star } from "lucide-react";
import { Alert, Button, Textarea, cx } from "./ui";
import { errMsg } from "../utils/format";

/** Rating + written review form (shown after a learner completes a course). */
export default function RatingModal({ onSubmit, onCancel }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handle = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return setError("Write a few words about your experience before submitting.");
    setBusy(true);
    setError("");
    try {
      await onSubmit(rating, comment.trim());
    } catch (err) {
      setError(errMsg(err, "Your review could not be submitted."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handle} className="card p-5" aria-busy={busy}>
      <fieldset className="mb-4">
        <legend className="label">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n} onClick={() => setRating(n)} className="rounded p-0.5">
              <Star size={26} strokeWidth={1.5} className={cx("transition", n <= rating ? "fill-accent-500 text-accent-500" : "fill-slate-100 text-slate-300")} />
            </button>
          ))}
        </div>
      </fieldset>
      <label htmlFor="review" className="label">Your review</label>
      <Textarea id="review" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What stood out about this course?" disabled={busy} />
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
      <div className="mt-4 flex gap-2">
        <Button type="submit" loading={busy}>Submit review</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>}
      </div>
    </form>
  );
}
