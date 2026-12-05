import { useCallback, useMemo } from "react";
import { enrollmentApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import useFetch from "./useFetch";

/** Enrolments + progress for the signed-in learner (no-op for other roles). */
export default function useEnrollments() {
  const { user } = useAuth();
  const enabled = user?.role === "learner";
  const { data, loading, reload, setData } = useFetch(() => enrollmentApi.mine(), [user?._id], { enabled });
  const list = useMemo(() => data || [], [data]);

  const byCourse = useMemo(() => Object.fromEntries(list.map((e) => [e.courseId._id, e])), [list]);

  const progressFor = useCallback(
    (courseId) => {
      const e = byCourse[courseId];
      if (!e) return { isEnrolled: false, percent: 0, completed: 0, completedLessonIds: [], enrollmentId: null };
      return {
        isEnrolled: true,
        percent: e.progressPercent,
        completed: e.completedLessonIds.length,
        completedLessonIds: e.completedLessonIds.map(String),
        enrollmentId: e._id,
      };
    },
    [byCourse]
  );

  const enrol = useCallback(
    async (courseId) => {
      await enrollmentApi.enrol(courseId);
      await reload();
    },
    [reload]
  );

  const completeLesson = useCallback(
    async (enrollmentId, lessonId) => {
      const res = await enrollmentApi.completeLesson(enrollmentId, lessonId);
      setData((prev) => (prev || []).map((e) => (e._id === enrollmentId ? { ...e, ...res.enrollment, courseId: e.courseId, progressPercent: res.progressPercent, totalLessons: res.totalLessons } : e)));
      return res;
    },
    [setData]
  );

  return { enrollments: list, loading: enabled && loading, progressFor, enrol, completeLesson, reload };
}
