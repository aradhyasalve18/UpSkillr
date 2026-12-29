import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, MessagesSquare, ClipboardCheck, FolderOpen } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Alert, Button, Field, Input, Logo } from "../components/ui";
import { RoleToggle } from "./Login";
import { errMsg } from "../utils/format";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const enforced = location.state?.enforceRole === "learner" ? "learner" : null;
  const [role, setRole] = useState(enforced || "learner");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selected = enforced || role;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return setError("Use a password with at least 8 characters.");
    setError("");
    setBusy(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, role: selected });
      // New accounts finish their profile first (education, headline …); then continue where they were headed.
      navigate("/profile?welcome=1", { replace: true, state: { next: location.state?.from } });
    } catch (err) {
      setError(errMsg(err, "Unable to create your account. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const perks = [
    [MessagesSquare, "Ask doubts in a live chat with your instructor"],
    [FolderOpen, "Download notes, slides and PDFs for every lecture"],
    [ClipboardCheck, "Submit assignments with clear deadlines"],
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-68px)] max-w-5xl items-center px-5 py-12">
      <div className="card grid w-full overflow-hidden shadow-raised lg:grid-cols-[1fr_1.1fr]">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-900 p-10 text-white lg:flex">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
          <div className="absolute -bottom-20 -left-10 h-60 w-60 rounded-full bg-white/5" />
          <Link to="/" className="relative" aria-label="UpSkillr home"><Logo light /></Link>
          <div className="relative">
            <h2 className="font-display text-3xl font-extrabold leading-tight text-white">Learn with someone in your corner.</h2>
            <ul className="mt-7 space-y-4 text-sm text-white/85">
              {perks.map(([Icon, text]) => (
                <li key={text} className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15"><Icon size={16} /></span><span className="pt-1">{text}</span></li>
              ))}
            </ul>
          </div>
          <p className="relative flex items-center gap-2 text-xs text-white/70"><Check size={14} /> Free to join · no card required</p>
        </div>

        <div className="p-8 sm:p-10">
          <h1 className="text-2xl">Create your account</h1>
          <p className="mt-1.5 text-sm text-ink-soft">Tell us how you'll use UpSkillr.</p>
          {enforced ? <Alert tone="info" className="mt-5">Creating a learner account so you can enrol.</Alert> : <RoleToggle role={role} setRole={setRole} />}

          <form onSubmit={submit} className="mt-5 space-y-4">
            <Field label="Full name"><Input required autoComplete="name" value={form.name} onChange={set("name")} placeholder="Your full name" /></Field>
            <Field label="Email address"><Input type="email" required autoComplete="email" value={form.email} onChange={set("email")} placeholder="name@yourmail.com" /></Field>
            <Field label="Password" hint="At least 8 characters."><Input type="password" required autoComplete="new-password" value={form.password} onChange={set("password")} placeholder="Create a password" /></Field>
            {error && <Alert tone="error">{error}</Alert>}
            <Button type="submit" loading={busy} className="w-full">Create {selected} account</Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-soft">
            Already have an account? <Link to="/login" state={location.state} className="font-semibold text-brand-700 hover:underline">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
