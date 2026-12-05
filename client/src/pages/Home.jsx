import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ClipboardCheck, EyeOff, FolderOpen, MessagesSquare, Search, Sparkles } from "lucide-react";
import { courseApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import { normalizeCourse } from "../utils/format";
import { CATEGORIES, categoryMeta } from "../constants";
import CourseCard from "../components/CourseCard";
import { useAuth } from "../context/AuthContext";
import useEnrollments from "../hooks/useEnrollments";
import { Avatar, Skeleton } from "../components/ui";

const FEATURES = [
  { icon: MessagesSquare, title: "Live doubt-solving", body: "Ask in a real-time chat attached to every lecture. Instructors reply with text, images, PDFs or slides." },
  { icon: EyeOff, title: "Ask without hesitation", body: "Post as yourself or anonymously. Classmates never see your name — only your instructor does." },
  { icon: FolderOpen, title: "Notes in one place", body: "Open or download the PDFs, documents and presentations your instructor shares for each lecture." },
  { icon: ClipboardCheck, title: "Clear deadlines", body: "Assignments and quizzes with a fair window that starts when you finish the lecture." },
];

function ChatPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="absolute -inset-4 rounded-[28px] bg-gradient-to-br from-brand-100 via-white to-accent-100 blur-2xl" />
      <div className="card relative p-5 shadow-raised">
        <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
          <p className="text-sm font-bold">Lecture 4 · Handling forms</p>
          <span className="pill pill-success"><span className="h-1.5 w-1.5 rounded-full bg-success-500" />Live</span>
        </div>
        <div className="space-y-4">
          <div className="flex gap-3">
            <Avatar name="Anonymous" size={32} className="!bg-slate-400" />
            <div>
              <p className="mb-1 text-xs font-semibold">Anonymous <span className="font-normal text-ink-faint">· 2m ago</span></p>
              <p className="rounded-2xl rounded-tl-md bg-slate-100 px-4 py-2.5 text-sm">Why does my input lose focus after every keystroke?</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Avatar name="Meera Kulkarni" size={32} />
            <div>
              <p className="mb-1 text-xs font-semibold">Meera <span className="pill pill-brand !py-0 !text-[10px]">Instructor</span></p>
              <p className="rounded-2xl rounded-tl-md bg-brand-50 px-4 py-2.5 text-sm">Your component is defined inside render, so it remounts. Move it out — slides attached.</p>
              <span className="mt-2 inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold"><FolderOpen size={13} className="text-accent-600" /> forms-fix.pptx</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { progressFor } = useEnrollments();
  const { data, loading } = useFetch(async () => (await courseApi.list()).courses.map(normalizeCourse), []);
  const courses = data || [];
  const featured = [...courses].sort((a, b) => b.rating - a.rating || b.learners - a.learners).slice(0, 3);
  const learners = courses.reduce((s, c) => s + c.learners, 0);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_80%_0%,#DCE7FF_0%,transparent_70%)]" />
        <div className="container-page relative grid items-center gap-14 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <span className="pill pill-brand mb-5"><Sparkles size={13} /> Learn · Ask · Build</span>
            <h1 className="text-4xl leading-[1.08] sm:text-5xl lg:text-[56px]">
              Skills you can use,<br /><span className="text-brand-600">taught by people who do the work.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink-soft">
              Short, practical courses with a real instructor behind every lecture — ask doubts live, download the notes, and submit assignments on a clear timeline.
            </p>
            <form
              onSubmit={(e) => { e.preventDefault(); navigate(`/courses?query=${encodeURIComponent(e.target.elements.query.value)}`); }}
              className="mt-8 flex max-w-xl items-center gap-2 rounded-2xl border border-line-strong bg-white p-2 shadow-card focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15"
              role="search"
            >
              <Search size={18} className="ml-3 shrink-0 text-ink-faint" />
              <input name="query" aria-label="Search courses" placeholder="What do you want to learn today?" className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-[15px] placeholder:text-ink-faint focus:outline-none" />
              <button className="btn btn-primary">Search</button>
            </form>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-ink-faint">Popular:</span>
              {CATEGORIES.slice(0, 3).map((c) => (
                <Link key={c} to={`/courses?category=${encodeURIComponent(c)}`} className="rounded-full border border-line bg-white px-3 py-1 font-medium text-ink-soft transition hover:border-brand-300 hover:text-brand-700">{c}</Link>
              ))}
            </div>
            {courses.length > 0 && (
              <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6">
                {[[courses.length, "courses"], [learners.toLocaleString(), "enrolments"], [CATEGORIES.length, "categories"]].map(([v, l]) => (
                  <div key={l}><dt className="sr-only">{l}</dt><dd className="font-display text-2xl font-extrabold">{v}</dd><dd className="text-sm text-ink-faint">{l}</dd></div>
                ))}
              </dl>
            )}
          </div>
          <ChatPreview />
        </div>
      </section>

      <section className="container-page py-20">
        <p className="eyebrow">Why UpSkillr</p>
        <h2 className="mt-2 max-w-2xl text-3xl sm:text-4xl">More than videos — a classroom you can actually talk to</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-raised">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><f.icon size={21} /></span>
              <h3 className="mt-5 text-lg">{f.title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="container-page py-16">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div><p className="eyebrow">Browse by topic</p><h2 className="mt-2 text-3xl">Find your next skill</h2></div>
            <Link to="/courses" className="hidden items-center gap-1 text-sm font-semibold text-brand-700 hover:underline sm:flex">All courses <ArrowRight size={15} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORIES.map((cat) => {
              const m = categoryMeta(cat);
              const count = courses.filter((c) => c.category === cat).length;
              return (
                <Link key={cat} to={`/courses?category=${encodeURIComponent(cat)}`} className="group rounded-2xl border border-line bg-canvas/60 p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:bg-white hover:shadow-card">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${m.tile}`}><m.icon size={20} /></span>
                  <p className="mt-4 font-semibold">{cat}</p>
                  <p className="mt-0.5 text-sm text-ink-faint">{count} {count === 1 ? "course" : "courses"}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <p className="eyebrow">Top rated</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">Featured courses</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-[420px]" />) : featured.map((c) => <CourseCard key={c.id} course={c} progress={progressFor(c.id)} />)}
        </div>
      </section>

      <section className="container-page pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 px-8 py-12 text-white sm:px-14">
          <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl text-white">Teach what you know</h2>
              <p className="mt-2 max-w-lg text-white/80">Publish lectures, share notes, answer doubts live and grade assignments — all from one dashboard.</p>
            </div>
            <Link to={user?.role === "instructor" ? "/instructor" : "/register"} className="btn bg-white text-brand-800 hover:bg-brand-50">Start teaching <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
