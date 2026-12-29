import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Award, GraduationCap, LogOut, Plus, Save, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Alert, Button, Field, Input, Select, Textarea, cx } from "../components/ui";
import { AttachmentList, AvatarUploader, FileUploader } from "../components/uploads";
import { errMsg } from "../utils/format";
import { defaultRouteFor } from "./Login";

const LEVELS = ["High school", "Diploma", "B.Tech / B.E.", "B.Sc", "BCA", "BBA", "M.Tech / M.E.", "M.Sc", "MCA", "MBA", "PhD", "Other"];
const blankEdu = () => ({ level: "", field: "", institution: "", status: "studying", startYear: "", endYear: "" });
const blankCert = () => ({ title: "", issuer: "", issuedOn: "", credentialUrl: "", fileUrl: "", filePublicId: "" });

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="card p-6">
      <div className="mb-5 flex items-start gap-3">
        {Icon && <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon size={19} /></span>}
        <div><h2 className="text-lg">{title}</h2>{description && <p className="text-sm text-ink-soft">{description}</p>}</div>
      </div>
      {children}
    </section>
  );
}

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const welcome = params.get("welcome") === "1";
  const isInstructor = user.role === "instructor" || user.role === "admin";
  const p = user.profile || {};

  const [name, setName] = useState(user.name);
  const [f, setF] = useState({ headline: p.headline || "", bio: p.bio || "", location: p.location || "", experienceYears: p.experienceYears ?? "", skills: (p.skills || []).join(", "), linkedin: p.links?.linkedin || "", github: p.links?.github || "", website: p.links?.website || "" });
  const [avatar, setAvatar] = useState(p.avatarUrl ? { url: p.avatarUrl } : null);
  const [education, setEducation] = useState(p.education?.length ? p.education.map((e) => ({ ...blankEdu(), ...e, startYear: e.startYear ?? "", endYear: e.endYear ?? "" })) : [blankEdu()]);
  const [certs, setCerts] = useState(p.certificates?.length ? p.certificates : []);
  const [state, setState] = useState({ busy: false, error: "", ok: false });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setEdu = (i, patch) => setEducation((l) => l.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const setCert = (i, patch) => setCerts((l) => l.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));

  const done = [f.headline, avatar, education.some((e) => e.level || e.institution), f.bio, isInstructor ? certs.length : f.skills].filter(Boolean).length;
  const pct = Math.round((done / 5) * 100);

  const save = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: "", ok: false });
    try {
      const saved = await updateProfile({
        name,
        profile: {
          headline: f.headline, bio: f.bio, location: f.location, avatarUrl: avatar?.url || "",
          experienceYears: f.experienceYears === "" ? null : Number(f.experienceYears),
          skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean),
          links: { linkedin: f.linkedin, github: f.github, website: f.website },
          education: education.map((x) => ({ ...x, startYear: x.startYear || undefined, endYear: x.endYear || undefined })),
          ...(isInstructor ? { certificates: certs } : {}),
        },
      });
      if (welcome) navigate(location.state?.next || defaultRouteFor(saved.role), { replace: true });
      else setState({ busy: false, error: "", ok: true });
    } catch (err) {
      setState({ busy: false, error: errMsg(err), ok: false });
    }
  };

  return (
    <div className="container-page max-w-3xl py-10">
      <p className="eyebrow">{welcome ? "Welcome to UpSkillr" : "Account"}</p>
      <h1 className="mt-1.5 text-3xl">{welcome ? "Tell us a little about yourself" : "Profile & settings"}</h1>
      <p className="mt-2 text-ink-soft">{isInstructor ? "Learners see this on your course pages — it builds trust." : "Your instructors see this when you ask doubts or submit work."}</p>
      {welcome && <Alert tone="info" className="mt-5">This takes a minute and you can change it any time. <button onClick={() => navigate(location.state?.next || defaultRouteFor(user.role), { replace: true })} className="font-semibold underline">Skip for now</button></Alert>}

      <div className="card mt-6 flex items-center gap-4 p-4">
        <div className="flex-1"><div className="mb-1.5 flex justify-between text-xs font-semibold"><span>Profile completeness</span><span className="tabular-nums">{pct}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={cx("h-full rounded-full transition-all", pct === 100 ? "bg-success-500" : "bg-brand-500")} style={{ width: `${pct}%` }} /></div></div>
      </div>

      <form onSubmit={save} className="mt-6 space-y-6">
        <Section title="Basic information">
          <div className="space-y-5">
            <AvatarUploader value={avatar} onChange={setAvatar} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name"><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></Field>
              <Field label="Email" hint="Your sign-in email can't be changed here."><Input value={user.email} disabled /></Field>
            </div>
            <Field label="Headline" hint={isInstructor ? "e.g. Senior Frontend Engineer at your company" : "e.g. Computer Engineering student"}><Input maxLength={120} value={f.headline} onChange={set("headline")} placeholder={isInstructor ? "Your role and expertise" : "What you study or do"} /></Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Location"><Input maxLength={80} value={f.location} onChange={set("location")} placeholder="City, country" /></Field>
              {isInstructor && <Field label="Years of experience"><Input type="number" min={0} max={60} value={f.experienceYears} onChange={set("experienceYears")} placeholder="e.g. 8" /></Field>}
            </div>
            <Field label="About you"><Textarea rows={4} maxLength={1200} value={f.bio} onChange={set("bio")} placeholder={isInstructor ? "Describe your background and teaching style." : "What are you hoping to learn?"} /></Field>
          </div>
        </Section>

        <Section icon={GraduationCap} title="Education" description="Where you're studying now, or where you studied.">
          <div className="space-y-4">
            {education.map((e, i) => (
              <div key={i} className="rounded-xl border border-line bg-slate-50/60 p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Degree / level"><Input list="edu-levels" value={e.level} onChange={(ev) => setEdu(i, { level: ev.target.value })} placeholder="Select or type" /></Field>
                  <Field label="Field of study"><Input value={e.field} onChange={(ev) => setEdu(i, { field: ev.target.value })} placeholder="e.g. Computer Engineering" /></Field>
                  <Field label="Institution" className="sm:col-span-2"><Input value={e.institution} onChange={(ev) => setEdu(i, { institution: ev.target.value })} placeholder="College or university name" /></Field>
                  <Field label="Status"><Select value={e.status} onChange={(ev) => setEdu(i, { status: ev.target.value })} options={[{ value: "studying", label: "Currently studying" }, { value: "completed", label: "Completed" }]} /></Field>
                  <div className="grid grid-cols-2 gap-3"><Field label="Start year"><Input type="number" value={e.startYear} onChange={(ev) => setEdu(i, { startYear: ev.target.value })} placeholder="2024" /></Field><Field label={e.status === "studying" ? "Expected end" : "End year"}><Input type="number" value={e.endYear} onChange={(ev) => setEdu(i, { endYear: ev.target.value })} placeholder="2028" /></Field></div>
                </div>
                {education.length > 1 && <button type="button" onClick={() => setEducation(education.filter((_, idx) => idx !== i))} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-error hover:underline"><Trash2 size={13} /> Remove</button>}
              </div>
            ))}
            <datalist id="edu-levels">{LEVELS.map((l) => <option key={l} value={l} />)}</datalist>
            <Button type="button" variant="secondary" size="sm" onClick={() => setEducation([...education, blankEdu()])}><Plus size={14} /> Add education</Button>
          </div>
        </Section>

        {isInstructor && (
          <Section icon={Award} title="Certificates" description="Add credentials that back up your expertise. Upload a scan or link to the verifiable credential.">
            <div className="space-y-4">
              {certs.map((c, i) => (
                <div key={i} className="rounded-xl border border-line bg-slate-50/60 p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Certificate title"><Input value={c.title} onChange={(e) => setCert(i, { title: e.target.value })} placeholder="e.g. AWS Certified Solutions Architect" /></Field>
                    <Field label="Issued by"><Input value={c.issuer || ""} onChange={(e) => setCert(i, { issuer: e.target.value })} placeholder="Issuing organisation" /></Field>
                    <Field label="Issued on"><Input type="month" value={c.issuedOn || ""} onChange={(e) => setCert(i, { issuedOn: e.target.value })} /></Field>
                    <Field label="Credential link (optional)"><Input value={c.credentialUrl || ""} onChange={(e) => setCert(i, { credentialUrl: e.target.value })} placeholder="https://…" /></Field>
                  </div>
                  <div className="mt-4">
                    <FileUploader purpose="certificate" max={1} compact label="Upload certificate (PDF or image)" hint="Up to 5 MB" value={c.fileUrl ? [{ name: `${c.title || "Certificate"}`, url: c.fileUrl, kind: c.fileUrl.endsWith(".pdf") ? "pdf" : "image" }] : []}
                      onChange={(files) => setCert(i, { fileUrl: files[0]?.url || "", filePublicId: files[0]?.publicId || "" })} />
                  </div>
                  <button type="button" onClick={() => setCerts(certs.filter((_, idx) => idx !== i))} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-error hover:underline"><Trash2 size={13} /> Remove certificate</button>
                </div>
              ))}
              <Button type="button" variant="secondary" size="sm" onClick={() => setCerts([...certs, blankCert()])}><Plus size={14} /> Add certificate</Button>
            </div>
          </Section>
        )}

        <Section title={isInstructor ? "Expertise & links" : "Skills & links"}>
          <div className="space-y-5">
            <Field label="Skills" hint="Separate with commas."><Input value={f.skills} onChange={set("skills")} placeholder="React, Node.js, MongoDB" /></Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="LinkedIn"><Input value={f.linkedin} onChange={set("linkedin")} placeholder="https://linkedin.com/in/…" /></Field>
              <Field label="GitHub"><Input value={f.github} onChange={set("github")} placeholder="https://github.com/…" /></Field>
              <Field label="Website"><Input value={f.website} onChange={set("website")} placeholder="https://…" /></Field>
            </div>
          </div>
        </Section>

        {state.error && <Alert tone="error">{state.error}</Alert>}
        {state.ok && <Alert tone="success">Profile saved.</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={state.busy}><Save size={16} /> {welcome ? "Save & continue" : "Save profile"}</Button>
          <Button type="button" variant="danger" onClick={() => { logout(); navigate("/"); }} className="ml-auto"><LogOut size={16} /> Log out</Button>
        </div>
      </form>
      <p className="mt-6 text-center text-xs text-ink-faint"><Link to="/" className="hover:text-brand-700">Back to home</Link></p>
    </div>
  );
}
