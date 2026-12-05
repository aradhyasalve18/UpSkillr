import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { courseApi } from "../services/api";
import useFetch from "../hooks/useFetch";
import useEnrollments from "../hooks/useEnrollments";
import { normalizeCourse } from "../utils/format";
import { CATEGORIES, LEVELS, categoryMeta } from "../constants";
import CourseCard from "../components/CourseCard";
import { Alert, Button, EmptyState, PageHeader, Select, Skeleton, cx } from "../components/ui";

const SORTS = [["popular", "Most popular"], ["rating", "Highest rated"], ["newest", "Newest"]];

function FilterGroup({ label, children }) {
  return <div className="mb-6 last:mb-0"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-faint">{label}</p><div className="flex flex-col gap-0.5">{children}</div></div>;
}

function FilterOption({ label, active, onClick, dot }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={cx("flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition", active ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-slate-50 hover:text-ink")}>
      {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}{label}
    </button>
  );
}

export default function CourseCatalog() {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const { progressFor } = useEnrollments();
  const { data, loading, error, reload } = useFetch(async () => (await courseApi.list()).courses.map(normalizeCourse), []);
  const courses = data || [];

  const query = params.get("query") || "";
  const category = params.get("category") || "";
  const level = params.get("level") || "";
  const sort = params.get("sort") || "popular";

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    const list = courses.filter((c) => (!q || c.title.toLowerCase().includes(q) || c.tagline.toLowerCase().includes(q)) && (!category || c.category === category) && (!level || c.level === level));
    if (sort === "rating") return list.sort((a, b) => b.rating - a.rating);
    if (sort === "newest") return list.sort((a, b) => new Date(b.updated) - new Date(a.updated));
    return list.sort((a, b) => b.learners - a.learners);
  }, [courses, query, category, level, sort]);

  const hasFilters = query || category || level;
  const categoriesInUse = new Set(courses.map((c) => c.category)).size;

  return (
    <div className="container-page py-10">
      <PageHeader eyebrow="Catalog" title="Explore courses" description={loading ? "Loading the catalog…" : `${courses.length} ${courses.length === 1 ? "course" : "courses"} across ${categoriesInUse} ${categoriesInUse === 1 ? "category" : "categories"}, taught by working practitioners.`} />

      <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:gap-8">
        <aside className={cx("lg:block lg:w-64 lg:shrink-0", showFilters ? "block" : "hidden")}>
          <div className="card p-5 lg:sticky lg:top-24">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base">Filters</h2>
              {hasFilters && <button onClick={() => setParams({}, { replace: true })} className="text-xs font-semibold text-brand-700 hover:underline">Clear all</button>}
            </div>
            <FilterGroup label="Category">
              {CATEGORIES.map((c) => <FilterOption key={c} label={c} dot={categoryMeta(c).dot} active={category === c} onClick={() => setParam("category", category === c ? "" : c)} />)}
            </FilterGroup>
            <FilterGroup label="Level">
              {LEVELS.map((l) => <FilterOption key={l} label={l} active={level === l} onClick={() => setParam("level", level === l ? "" : l)} />)}
            </FilterGroup>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
              <input value={query} onChange={(e) => setParam("query", e.target.value)} placeholder="Search courses by title or topic" aria-label="Search courses" className="input pl-10" />
            </div>
            <Button variant="secondary" className="lg:hidden" onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal size={15} /> Filters</Button>
            <Select aria-label="Sort courses" value={sort} onChange={(e) => setParam("sort", e.target.value)} options={SORTS.map(([value, label]) => ({ value, label }))} className="sm:w-48" />
          </div>

          {hasFilters && (
            <div className="mb-5 flex flex-wrap gap-2">
              {[[query && `“${query}”`, "query"], [category, "category"], [level, "level"]].filter(([l]) => l).map(([l, k]) => (
                <span key={k} className="pill pill-brand gap-1.5 !py-1.5 pl-3">{l}<button onClick={() => setParam(k, "")} aria-label={`Remove ${l}`} className="rounded-full p-0.5 hover:bg-brand-100"><X size={12} /></button></span>
              ))}
            </div>
          )}

          {error ? (
            <Alert tone="error">{error} <button onClick={reload} className="ml-2 font-semibold underline">Try again</button></Alert>
          ) : loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-[420px]" />)}</div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={Search} title="No courses match those filters" description="Try a different keyword, or clear the filters to see everything." action={<Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((c) => <CourseCard key={c.id} course={c} progress={progressFor(c.id)} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
