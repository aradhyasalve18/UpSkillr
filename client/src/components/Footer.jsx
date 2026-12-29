import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Logo } from "./ui";

export default function Footer() {
  const { user } = useAuth();
  const col = "mb-3 text-xs font-bold uppercase tracking-[0.1em] text-ink";
  const link = "text-sm text-ink-soft transition hover:text-brand-700";

  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" aria-label="UpSkillr home"><Logo /></Link>
            <p className="mt-4 max-w-xs text-sm text-ink-soft">
              Practical courses taught by working practitioners — with live doubt-solving, notes and assignments built in.
            </p>
          </div>

          <div>
            <p className={col}>Learn</p>
            <ul className="space-y-2.5">
              <li><Link to="/courses" className={link}>Explore courses</Link></li>
              {!user && <li><Link to="/register" className={link}>Create an account</Link></li>}
              {user?.role === "learner" && <li><Link to="/dashboard?tab=progress" className={link}>Your progress</Link></li>}
            </ul>
          </div>

          {(!user || user.role === "instructor") && (
            <div>
              <p className={col}>Teach</p>
              <ul className="space-y-2.5">
                <li><Link to="/instructor" className={link}>Instructor dashboard</Link></li>
                <li><Link to="/instructor/new" className={link}>Publish a course</Link></li>
              </ul>
            </div>
          )}

          <div>
            <p className={col}>Platform</p>
            <ul className="space-y-2.5">
              {user?.role === "admin" && <li><Link to="/admin" className={link}>Admin console</Link></li>}
              {user && <li><Link to="/profile" className={link}>Profile & settings</Link></li>}
              <li><a href="https://github.com/aradhyasalve18/UpSkillr" target="_blank" rel="noreferrer" className={`${link} inline-flex items-center gap-1.5`}><ExternalLink size={13} /> Source code</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-ink-faint md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getFullYear()} UpSkillr. Built with the MERN stack, Socket.io and Cloudinary.</span>
          <span>Learn · Ask · Build</span>
        </div>
      </div>
    </footer>
  );
}
