import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Menu, User as UserIcon, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Avatar, Logo, cx } from "./ui";

function linksFor(user) {
  if (!user) return [{ to: "/courses", label: "Discover" }];
  if (user.role === "learner")
    return [
      { to: "/courses", label: "Discover" },
      { to: "/dashboard?tab=learning", label: "My learning" },
      { to: "/dashboard?tab=progress", label: "Progress" },
    ];
  if (user.role === "instructor")
    return [
      { to: "/instructor", label: "Dashboard" },
      { to: "/instructor?tab=courses", label: "My courses" },
      { to: "/instructor/doubts", label: "Doubts" },
      { to: "/instructor/submissions", label: "Submissions" },
      { to: "/instructor?tab=students", label: "Students" },
    ];
  return [{ to: "/admin", label: "Admin" }, { to: "/courses", label: "All courses" }];
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const menuRef = useRef(null);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [pathname, search]);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  // Login / sign-up screens stay focused: no catalog link there (the logo still leads home).
  const authPage = pathname === "/login" || pathname === "/register";
  const links = authPage ? [] : linksFor(user);
  const isActive = (to) => {
    const [path, query] = to.split("?");
    if (query) return pathname === path && search === `?${query}`;
    return pathname === path && !search.includes("tab=");
  };
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-md">
      <div className="container-page flex h-[68px] items-center justify-between gap-6">
        <Link to="/" aria-label="UpSkillr home" className="flex items-center gap-3">
          <Logo />
          {user?.role === "instructor" && <span className="pill pill-brand hidden sm:inline-flex">Instructor</span>}
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              aria-current={isActive(l.to) ? "page" : undefined}
              className={cx("rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors", isActive(l.to) ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-slate-100 hover:text-ink")}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {!user ? (
            <>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/register" className="btn btn-primary">Get started</Link>
            </>
          ) : (
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu" className="flex items-center gap-2.5 rounded-full border border-line py-1 pl-1 pr-3 transition hover:bg-slate-50">
                <Avatar name={user.name} src={user.profile?.avatarUrl} size={32} />
                <span className="text-sm font-semibold">{user.name.split(" ")[0]}</span>
                <ChevronDown size={14} className="text-ink-faint" />
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 mt-2 w-64 animate-fade-up rounded-2xl border border-line bg-white p-2 shadow-raised">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-ink-faint">{user.email}</p>
                    <span className="pill pill-muted mt-2 capitalize">{user.role}</span>
                  </div>
                  <div className="my-1 border-t border-line" />
                  <Link to="/profile" role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft hover:bg-slate-50 hover:text-ink">
                    <UserIcon size={16} /> Profile & settings
                  </Link>
                  <button role="menuitem" onClick={handleLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-error hover:bg-error-50">
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button className="rounded-lg p-2 text-ink md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="animate-fade-up border-t border-line bg-white px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className={cx("rounded-lg px-3 py-2.5 text-sm font-semibold", isActive(l.to) ? "bg-brand-50 text-brand-700" : "text-ink-soft")}>{l.label}</Link>
            ))}
            {links.length > 0 && <div className="my-2 border-t border-line" />}
            {user ? (
              <>
                <Link to="/profile" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-soft">Profile & settings</Link>
                <button onClick={handleLogout} className="rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-error">Log out</button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" className="btn btn-secondary flex-1">Log in</Link>
                <Link to="/register" className="btn btn-primary flex-1">Get started</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
