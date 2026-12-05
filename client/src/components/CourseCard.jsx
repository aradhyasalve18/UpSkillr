import { Link } from "react-router-dom";
import { Clock, BookOpen, Users } from "lucide-react";
import CourseCover from "./CourseCover";
import { Avatar, ProgressBar, RatingStars } from "./ui";
import { categoryMeta } from "../constants";

export default function CourseCard({ course, progress }) {
  const meta = categoryMeta(course.category);
  const teacher = course.instructorUser;

  return (
    <Link
      to={`/courses/${course.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-raised"
    >
      <CourseCover course={course} className="transition duration-500 group-hover:scale-[1.02]" />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-2 font-semibold text-ink-soft">
            <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
            {course.category}
          </span>
          <span className="font-medium text-ink-faint">{course.level}</span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-[17px] leading-snug group-hover:text-brand-700">{course.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{course.tagline}</p>

        <div className="mt-4 flex items-center gap-2.5">
          <Avatar name={teacher?.name || "Instructor"} src={teacher?.profile?.avatarUrl} size={26} />
          <span className="truncate text-[13px] font-medium text-ink-soft">{teacher?.name || "UpSkillr Instructor"}</span>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-ink-faint">
            <RatingStars value={course.rating} count={course.ratingCount} size={13} />
            <span className="inline-flex items-center gap-3">
              <span className="inline-flex items-center gap-1"><BookOpen size={13} />{course.lessonsCount}</span>
              <span className="inline-flex items-center gap-1"><Clock size={13} />{course.duration}</span>
            </span>
          </div>
          {progress?.isEnrolled ? (
            <ProgressBar className="mt-3.5" percent={progress.percent} label={progress.percent === 100 ? "Completed" : "Your progress"} />
          ) : (
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-faint">
              <Users size={13} /> {course.learners.toLocaleString()} learners enrolled
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
