import { Compass } from "lucide-react";
import { LinkButton } from "../components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-68px)] max-w-md flex-col items-center justify-center px-5 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Compass size={30} /></span>
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-2 text-3xl">We couldn't find that page</h1>
      <p className="mt-2 text-sm text-ink-soft">The link may be broken, or the page may have moved.</p>
      <div className="mt-7 flex gap-3"><LinkButton to="/">Back to home</LinkButton><LinkButton to="/courses" variant="secondary">Browse courses</LinkButton></div>
    </div>
  );
}
