import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { GraduationCap, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { RoleToggle, Field } from "./Login";


function getDefaultRouteForRole(role) {
  if (role === "instructor") return "/instructor";
  if (role === "admin") return "/admin";
  return "/dashboard";
}

function getApiErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.errors?.[0]?.message ||
    fallback
  );
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const enforcedRole = location.state?.enforceRole === "learner" ? "learner" : null;
  const [role, setRole] = useState(enforcedRole || "learner");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedRole = enforcedRole || role;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setError("Fill in your name, email, and a password to create an account.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const authenticatedUser = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role: selectedRole,
      });
      const requiredRole = location.state?.requiredRole;
      const canUseFrom =
        location.state?.from && (!requiredRole || requiredRole === authenticatedUser.role);
      const redirectTo = canUseFrom ? location.state.from : getDefaultRouteForRole(authenticatedUser.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create account. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl items-center px-5 py-16">
      <div className="grid w-full overflow-hidden rounded-md border border-border-subtle bg-surface shadow-card lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-brand-500 p-10 text-white lg:flex">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-white/15">
              <GraduationCap size={18} />
            </span>
            <span className="font-display text-xl font-semibold">UpSkillr</span>
          </Link>
          <div>
            <h2 className="font-display text-2xl font-medium leading-snug">
              Every lesson you finish is one node further along the path.
            </h2>
            <ul className="mt-6 space-y-3 text-sm text-white/80">
              {[
                "Free to enrol in any published course",
                "Progress tracked automatically, lesson by lesson",
                "Rate and review once you've completed a course",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-white/60">EDU-WEB-2026-088 · UpSkillr platform</p>
        </div>

        <div className="p-8 sm:p-10">
          <h1 className="font-display text-2xl font-medium text-ink">Create your account</h1>
          <p className="mt-1 text-sm text-ink-soft">Choose how you'll use UpSkillr — you can teach and learn with separate accounts.</p>

          {enforcedRole ? (
            <div className="mt-5 rounded bg-canvas p-3 text-center text-sm font-medium text-brand-500">
              Registering as Learner
            </div>
          ) : (
            <RoleToggle role={role} setRole={setRole} />
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <Field label="Full name" value={name} onChange={setName} placeholder="Kira Sharma" required />
            <Field label="Email" value={email} onChange={setEmail} type="email" placeholder="you@example.com" required />
            <Field label="Password" value={password} onChange={setPassword} type="password" placeholder="At least 8 characters" required />

            {error && <p className="text-sm text-error">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded bg-brand-500 py-2.5 text-sm font-medium text-white transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating account..." : `Create ${selectedRole} account`}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-soft">
            Already have an account?{" "}
            <Link to="/login" state={location.state} className="font-medium text-brand-500 hover:text-brand-900">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
