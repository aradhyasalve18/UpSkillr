import { Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { LinkButton, PageLoader } from "./ui";

export default function ProtectedRoute({ role, children }) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) return <PageLoader label="Verifying your session…" />;

  if (!user) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}`, requiredRole: role }} replace />;
  }

  if (role && user.role !== role) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-5 py-24 text-center">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-error-50 text-error">
          <ShieldAlert size={26} />
        </span>
        <h1 className="text-2xl">This area isn't available to you</h1>
        <p className="mt-2 text-sm text-ink-soft">It's reserved for {role} accounts, and you're signed in as a {user.role}.</p>
        <LinkButton to="/" variant="secondary" className="mt-6">Back to home</LinkButton>
      </div>
    );
  }
  return children;
}
