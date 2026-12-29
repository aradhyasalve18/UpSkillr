import { useRef, useState } from "react";
import { EyeOff, Send, X } from "lucide-react";
import { AttachButton, AttachmentList, UploadJobs, useUploader } from "./uploads";
import { Select, cx } from "./ui";
import { errMsg } from "../utils/format";

/**
 * Chat composer used for asking doubts and replying.
 * showIdentity → learners get a "Post as: My name / Anonymous" dropdown BEFORE the send button.
 */
export default function Composer({ onSend, placeholder = "Type your message…", showIdentity = false, submitLabel = "Send", rows = 2, compact }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [anonymous, setAnonymous] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const filesRef = useRef([]);
  filesRef.current = files;

  const up = useUploader("doubt", (f) => setFiles([...filesRef.current, f]));
  const canSend = (text.trim() || files.length) && !up.busy && !sending;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    setError("");
    try {
      await onSend({ text: text.trim(), attachments: files, anonymous: showIdentity && anonymous });
      setText("");
      setFiles([]);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={cx("rounded-2xl border border-line-strong bg-white p-3 transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15")}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }}
        rows={rows}
        maxLength={4000}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full resize-none border-0 bg-transparent px-1 py-1 text-sm text-ink placeholder:text-ink-faint focus:outline-none"
      />
      {(files.length > 0 || up.jobs.length > 0) && (
        <div className="mb-2 space-y-2">
          <AttachmentList items={files} onRemove={(i) => setFiles(files.filter((_, idx) => idx !== i))} />
          <UploadJobs jobs={up.jobs} dismiss={up.dismiss} />
        </div>
      )}
      <div className={cx("flex flex-wrap items-center gap-2", compact ? "pt-1" : "border-t border-line pt-2.5")}>
        <AttachButton onPick={(list) => up.start(Array.from(list).slice(0, Math.max(0, 5 - files.length)))} disabled={files.length >= 5} />
        <span className="hidden text-xs text-ink-faint sm:inline">Images, PDF, Word, PowerPoint</span>
        <div className="ml-auto flex items-center gap-2">
          {showIdentity && (
            <div className="flex items-center gap-1.5">
              {anonymous && <EyeOff size={15} className="text-brand-600" aria-hidden="true" />}
              <label htmlFor="post-as" className="sr-only">Post as</label>
              <Select id="post-as" value={anonymous ? "anon" : "me"} onChange={(e) => setAnonymous(e.target.value === "anon")} className="!w-auto !rounded-lg !py-1.5 text-[13px] font-semibold"
                options={[{ value: "me", label: "Share as: My name" }, { value: "anon", label: "Share as: Anonymous" }]} />
            </div>
          )}
          <button type="button" onClick={send} disabled={!canSend} className="btn btn-primary btn-sm">
            <Send size={14} /> {sending ? "Sending…" : submitLabel}
          </button>
        </div>
      </div>
      {showIdentity && anonymous && (
        <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">
          <EyeOff size={13} /> Other students will see “Anonymous”. Your instructor can still see who asked.
        </p>
      )}
      {error && <p className="mt-2 flex items-center gap-1 text-xs font-medium text-error" role="alert"><X size={13} />{error}</p>}
    </div>
  );
}
