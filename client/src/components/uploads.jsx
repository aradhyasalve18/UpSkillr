import { useRef, useState } from "react";
import { CheckCircle2, Download, ExternalLink, ImagePlus, Loader2, Paperclip, Trash2, UploadCloud, Video, X, AlertTriangle } from "lucide-react";
import { uploadFile, imageSize } from "../services/upload";
import { COVER } from "../constants";
import { downloadUrl, errMsg, fileMeta, formatBytes, openUrl } from "../utils/format";
import { cx } from "./ui";

/** Runs uploads with per-file progress. start(files) → resolves each file via onDone(result). */
export function useUploader(purpose, onDone) {
  const [jobs, setJobs] = useState([]);
  const patch = (id, p) => setJobs((j) => j.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const start = (files) =>
    Promise.all(
      Array.from(files).map(async (file) => {
        const id = `${file.name}-${Date.now()}-${Math.random()}`;
        setJobs((j) => [...j, { id, name: file.name, progress: 0 }]);
        try {
          const result = await uploadFile(file, purpose, (progress) => patch(id, { progress }));
          setJobs((j) => j.filter((x) => x.id !== id));
          onDone(result, file);
        } catch (err) {
          patch(id, { error: errMsg(err, "Upload failed") });
        }
      })
    );

  return { jobs, start, busy: jobs.some((j) => !j.error), dismiss: (id) => setJobs((j) => j.filter((x) => x.id !== id)) };
}

export function UploadJobs({ jobs, dismiss }) {
  if (!jobs.length) return null;
  return (
    <ul className="space-y-2">
      {jobs.map((j) => (
        <li key={j.id} className="rounded-xl border border-line bg-slate-50 px-3 py-2 text-sm">
          <div className="flex items-center gap-2">
            {j.error ? <AlertTriangle size={15} className="text-error" /> : <Loader2 size={15} className="animate-spin text-brand-600" />}
            <span className="min-w-0 flex-1 truncate font-medium">{j.name}</span>
            {j.error ? (
              <button type="button" onClick={() => dismiss(j.id)} aria-label="Dismiss" className="text-ink-faint hover:text-ink"><X size={15} /></button>
            ) : (
              <span className="text-xs tabular-nums text-ink-faint">{j.progress}%</span>
            )}
          </div>
          {j.error ? (
            <p className="mt-1 text-xs text-error">{j.error}</p>
          ) : (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${j.progress}%` }} /></div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Files shown as rows (icon, name, size, Open / Download). Pass onRemove to show a remove button instead. */
export function AttachmentList({ items = [], onRemove, className }) {
  if (!items.length) return null;
  return (
    <ul className={cx("space-y-2", className)}>
      {items.map((f, i) => {
        const kind = f.kind || f.type || "other";
        const meta = fileMeta(kind);
        const Icon = meta.icon;
        const isLink = kind === "link";
        return (
          <li key={`${f.url}-${i}`} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5">
            {kind === "image" && !onRemove ? (
              <a href={f.url} target="_blank" rel="noreferrer" className="shrink-0"><img src={f.url} alt="" loading="lazy" className="h-10 w-10 rounded-lg object-cover" /></a>
            ) : (
              <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", meta.tone)}><Icon size={18} /></span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{f.title || f.name || f.url}</p>
              <p className="text-xs text-ink-faint">{meta.label}{f.bytes ? ` · ${formatBytes(f.bytes)}` : ""}</p>
            </div>
            {onRemove ? (
              <button type="button" onClick={() => onRemove(i)} aria-label={`Remove ${f.name || f.title}`} className="rounded-lg p-2 text-ink-faint hover:bg-error-50 hover:text-error"><Trash2 size={16} /></button>
            ) : (
              <div className="flex shrink-0 gap-1">
                <a href={openUrl(f)} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" title="Open in a new tab"><ExternalLink size={14} /> Open</a>
                {!isLink && <a href={downloadUrl(f.url)} className="btn btn-secondary btn-sm" title="Download"><Download size={14} /></a>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Drag-and-drop uploader for any documents (PDF, DOCX, PPTX, images ...). value = array of attachments. */
export function FileUploader({ purpose, value = [], onChange, max = 5, label = "Attach files", hint, accept, compact }) {
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  // Parallel uploads finish at different times, so always append to the latest list.
  const latest = useRef(value);
  latest.current = value;
  const add = (file) => {
    latest.current = [...latest.current, file];
    onChange(latest.current);
  };
  const uploader = useUploader(purpose, add);
  const room = max - value.length - uploader.jobs.length;

  const pick = (files) => {
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (list.length) uploader.start(list);
  };

  return (
    <div className="space-y-3">
      <AttachmentList items={value} onRemove={(i) => onChange(value.filter((_, idx) => idx !== i))} />
      <UploadJobs jobs={uploader.jobs} dismiss={uploader.dismiss} />
      {room > 0 && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
          className={cx("flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 text-center transition", compact ? "py-3" : "py-6", drag ? "border-brand-500 bg-brand-50" : "border-line-strong bg-slate-50/60 hover:border-brand-300 hover:bg-brand-50/50")}
        >
          <UploadCloud size={compact ? 18 : 22} className="text-brand-600" />
          <span className="text-sm font-semibold text-ink">{label}</span>
          <span className="text-xs text-ink-faint">{hint || "Drag & drop or click to browse"}</span>
        </button>
      )}
      <input ref={input} type="file" hidden multiple accept={accept} onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

const rule = (ok, text) => (
  <li className="flex items-start gap-2"><CheckCircle2 size={14} className={cx("mt-0.5 shrink-0", ok === false ? "text-slate-300" : "text-success-600")} />{text}</li>
);

/**
 * Cover image uploader. The size guidance is deliberately explicit because the same image is
 * shown at 16:9 on course cards and as the banner on the course page.
 */
export function CoverUploader({ value, onChange }) {
  return (
    <ImageUploader
      purpose="cover"
      value={value}
      onChange={onChange}
      frame="aspect-video"
      spec={COVER}
      title="Course cover image"
      recommended={`${COVER.width} × ${COVER.height} px`}
      ratioLabel="16:9 (landscape)"
      ratio={16 / 9}
      guidance={
        <ul className="space-y-1.5 text-xs text-ink-soft">
          {rule(true, <>Recommended size <b>{COVER.width} × {COVER.height} px</b> (16:9)</>)}
          {rule(true, <>Minimum <b>{COVER.minWidth} × {COVER.minHeight} px</b> — smaller images look blurry</>)}
          {rule(true, <>JPG, PNG or WebP, up to <b>{COVER.maxMB} MB</b></>)}
          {rule(true, <>Images that aren't 16:9 are centre-cropped — keep text and faces away from the edges</>)}
        </ul>
      }
    />
  );
}

export function AvatarUploader({ value, onChange }) {
  return (
    <ImageUploader
      purpose="avatar"
      value={value}
      onChange={onChange}
      frame="aspect-square w-36 rounded-full"
      spec={{ minWidth: 200, minHeight: 200, maxMB: 2 }}
      title="Profile photo"
      recommended="400 × 400 px"
      ratioLabel="1:1 (square)"
      ratio={1}
      guidance={<p className="text-xs text-ink-soft">Square photo, at least 200 × 200 px, JPG/PNG/WebP up to 2 MB.</p>}
    />
  );
}

function ImageUploader({ purpose, value, onChange, frame, spec, title, recommended, ratioLabel, ratio, guidance }) {
  const input = useRef(null);
  const [state, setState] = useState({ busy: false, progress: 0, error: "", notice: "" });

  const handle = async (file) => {
    if (!file) return;
    setState({ busy: true, progress: 0, error: "", notice: "" });
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please choose a JPG, PNG or WebP image.");
      if (file.size > spec.maxMB * 1024 * 1024) throw new Error(`That image is ${formatBytes(file.size)}. Maximum is ${spec.maxMB} MB.`);
      const { width, height } = await imageSize(file);
      if (width < spec.minWidth || height < spec.minHeight) {
        throw new Error(`That image is ${width} × ${height} px — too small. Use at least ${spec.minWidth} × ${spec.minHeight} px (recommended ${recommended}).`);
      }
      const off = Math.abs(width / height - ratio) / ratio > 0.04;
      const result = await uploadFile(file, purpose, (progress) => setState((s) => ({ ...s, progress })));
      onChange({ url: result.url, publicId: result.publicId });
      setState({
        busy: false, progress: 100, error: "",
        notice: off ? `Uploaded (${width} × ${height}). It isn't ${ratioLabel}, so it will be centre-cropped.` : `Uploaded (${width} × ${height}) — perfect fit.`,
      });
    } catch (err) {
      setState({ busy: false, progress: 0, error: errMsg(err, "Upload failed"), notice: "" });
    }
  };

  return (
    <div>
      <p className="label">{title}</p>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div className={cx("relative overflow-hidden border-2 border-dashed border-line-strong bg-slate-50", frame, !frame.includes("rounded-full") && "rounded-xl")}>
            {value?.url ? (
              <img src={value.url} alt="Preview" className="h-full w-full object-cover" />
            ) : (
              <button type="button" onClick={() => input.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-ink-faint hover:text-brand-600">
                <ImagePlus size={26} />
                <span className="text-xs font-semibold">{recommended}</span>
              </button>
            )}
            {state.busy && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 text-sm font-semibold text-brand-700">
                <Loader2 className="animate-spin" size={22} /> {state.progress}%
              </div>
            )}
          </div>
          <div className="mt-2.5 flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => input.current?.click()} disabled={state.busy}>
              <UploadCloud size={14} /> {value?.url ? "Replace" : "Upload image"}
            </button>
            {value?.url && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { onChange(null); setState({ busy: false, progress: 0, error: "", notice: "" }); }}><Trash2 size={14} /> Remove</button>}
          </div>
          <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => { handle(e.target.files[0]); e.target.value = ""; }} />
        </div>
        <div className="rounded-xl bg-brand-50/60 p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-700">Image requirements</p>
          {guidance}
        </div>
      </div>
      {state.error && <p className="mt-2 text-sm font-medium text-error" role="alert">{state.error}</p>}
      {state.notice && <p className="mt-2 text-sm font-medium text-success-700">{state.notice}</p>}
    </div>
  );
}

/** Lecture video (MP4 → Cloudinary). Reads the duration from the file so the instructor doesn't have to type it. */
export function VideoUploader({ value, onChange, onDuration }) {
  const input = useRef(null);
  const [state, setState] = useState({ busy: false, progress: 0, error: "" });

  const readDuration = (file) =>
    new Promise((resolve) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => {
        URL.revokeObjectURL(v.src);
        resolve(v.duration);
      };
      v.onerror = () => resolve(null);
      v.src = URL.createObjectURL(file);
    });

  const handle = async (file) => {
    if (!file) return;
    setState({ busy: true, progress: 0, error: "" });
    try {
      if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) throw new Error("Please choose an MP4, WebM or MOV video.");
      const secs = await readDuration(file);
      const result = await uploadFile(file, "lesson-video", (progress) => setState((s) => ({ ...s, progress })));
      onChange({ url: result.url, publicId: result.publicId });
      if (secs && onDuration) {
        const m = Math.max(1, Math.round(secs / 60));
        onDuration(m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
      }
      setState({ busy: false, progress: 100, error: "" });
    } catch (err) {
      setState({ busy: false, progress: 0, error: errMsg(err, "Upload failed") });
    }
  };

  return (
    <div>
      <p className="label">Lecture video</p>
      {value?.url ? (
        <div className="overflow-hidden rounded-xl border border-line bg-ink">
          <video src={value.url} controls preload="metadata" className="aspect-video w-full" />
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} disabled={state.busy} className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-slate-50 text-ink-faint transition hover:border-brand-300 hover:text-brand-600">
          {state.busy ? <><Loader2 className="animate-spin" size={26} /><span className="text-sm font-semibold">Uploading… {state.progress}%</span></> : <><Video size={28} /><span className="text-sm font-semibold">Upload MP4 video</span></>}
        </button>
      )}
      {state.busy && value?.url && <p className="mt-2 text-sm font-semibold text-brand-700">Uploading… {state.progress}%</p>}
      <div className="mt-2.5 flex gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => input.current?.click()} disabled={state.busy}><UploadCloud size={14} /> {value?.url ? "Replace video" : "Choose file"}</button>
        {value?.url && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(null)}><Trash2 size={14} /> Remove</button>}
      </div>
      <p className="hint">MP4 (H.264) recommended · 16:9 · 720p or 1080p · up to 100 MB. Duration is detected automatically.</p>
      {state.error && <p className="mt-1.5 text-sm font-medium text-error" role="alert">{state.error}</p>}
      <input ref={input} type="file" hidden accept="video/mp4,video/webm,video/quicktime" onChange={(e) => { handle(e.target.files[0]); e.target.value = ""; }} />
    </div>
  );
}

/** Small paperclip button + chips, used inside the chat composer. */
export function AttachButton({ onPick, disabled }) {
  const input = useRef(null);
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => input.current?.click()} className="btn btn-ghost btn-sm" aria-label="Attach files" title="Attach images, PDFs, documents or slides">
        <Paperclip size={16} /> Attach
      </button>
      <input ref={input} type="file" hidden multiple onChange={(e) => { onPick(e.target.files); e.target.value = ""; }} />
    </>
  );
}
