import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, PenSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Alert, Button, Field, Input, Logo, cx } from "../components/ui";
import { errMsg } from "../utils/format";

export const defaultRouteFor = (role) => (role === "instructor" ? "/instructor" : role === "admin" ? "/admin" : "/dashboard");

export function RoleToggle({ role, setRole }) {
  const opts = [["learner", BookOpen, "I want to learn"], ["instructor", PenSquare, "I want to teach"]];
  return (
    <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Account type">
      {opts.map(([id, Icon, label]) => (
        <button key={id} type="button" role="radio" aria-checked={role === id} onClick={() => setRole(id)}
          className={cx("flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition", role === id ? "bg-white text-brand-700 shadow-sm" : "text-ink-soft hover:text-ink")}>
          <Icon size={15} /> {label}
        </button>
      ))}
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      const required = location.state?.requiredRole;
      const from = location.state?.from;
      navigate(from && (!required || required === u.role) ? from : defaultRouteFor(u.role), { replace: true });
    } catch (err) {
      setError(errMsg(err, "Unable to log in. Please check your credentials."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-68px)] max-w-md flex-col justify-center px-5 py-14">
      <Link to="/" className="mx-auto mb-8" aria-label="UpSkillr home"><Logo size={40} /></Link>
      <div className="card p-8 shadow-raised">
        <h1 className="text-2xl">Welcome back</h1>
        <p className="mt-1.5 text-sm text-ink-soft">Log in to pick up your courses where you left off.</p>
        {location.state?.enforceRole && <Alert tone="info" className="mt-5">Log in with a learner account to enrol in this course.</Alert>}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Email address"><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@yourmail.com" /></Field>
          <Field label="Password"><Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" /></Field>
          {error && <Alert tone="error">{error}</Alert>}
          <Button type="submit" loading={busy} className="w-full">Log in</Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-soft">
          New to UpSkillr?{" "}
          <Link to="/register" state={location.state} className="font-semibold text-brand-700 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
