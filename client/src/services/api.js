import axios from "axios";
import { API_URL, TOKEN_KEY } from "../constants";

/** Shared Axios instance. Set VITE_API_URL in client/.env when deploying. */
const api = axios.create({ baseURL: API_URL, headers: { "Content-Type": "application/json" } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired / invalid token → clear the session (but not for failed login attempts).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthAttempt = url.includes("/auth/login") || url.includes("/auth/register");
    if (error.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent("upskillr:unauthorized"));
    }
    return Promise.reject(error);
  }
);

const data = (p) => p.then((r) => r.data);
const payload = (p) => p.then((r) => r.data?.data);

export const authApi = {
  login: (body) => api.post("/auth/login", body),
  register: (body) => api.post("/auth/register", body),
  me: () => api.get("/auth/me"),
  updateProfile: (body) => data(api.put("/auth/profile", body)),
};

export const courseApi = {
  list: (params) => payload(api.get("/courses", { params: { limit: 50, ...params } })),
  detail: (slug) => payload(api.get(`/courses/${slug}`)),
  mine: () => payload(api.get("/courses/mine")),
  create: (body) => payload(api.post("/courses", body)),
  update: (id, body) => payload(api.put(`/courses/${id}`, body)),
  publish: (id) => payload(api.patch(`/courses/${id}/publish`)),
  remove: (id) => api.delete(`/courses/${id}`),
  reviews: (id) => payload(api.get(`/courses/${id}/reviews`)),
};

export const lessonApi = {
  add: (courseId, body) => payload(api.post(`/courses/${courseId}/lessons`, body)),
  update: (id, body) => payload(api.put(`/lessons/${id}`, body)),
  remove: (id) => api.delete(`/lessons/${id}`),
  addQuiz: (id, body) => payload(api.patch(`/lessons/${id}/quiz`, body)),
  gradeQuiz: (id, answers) => payload(api.post(`/lessons/${id}/quiz/grade`, { answers })),
};

export const enrollmentApi = {
  enrol: (courseId) => data(api.post("/enrollments", { courseId })),
  completeLesson: (enrollmentId, lessonId) => data(api.patch(`/enrollments/${enrollmentId}/lessons/${lessonId}`)),
  mine: () => data(api.get("/enrollments/me")),
  submitReview: (courseId, body) => data(api.post(`/courses/${courseId}/reviews`, body)),
};

export const uploadApi = { sign: (purpose) => payload(api.post("/uploads/sign", { purpose })) };

export const doubtApi = {
  list: (courseId, params) => payload(api.get(`/courses/${courseId}/doubts`, { params })),
  create: (courseId, body) => payload(api.post(`/courses/${courseId}/doubts`, body)),
  reply: (id, body) => payload(api.post(`/doubts/${id}/messages`, body)),
  setStatus: (id, status) => payload(api.patch(`/doubts/${id}/status`, { status })),
};

export const assignmentApi = {
  forCourse: (courseId) => payload(api.get(`/courses/${courseId}/assignments`)),
  create: (lessonId, body) => payload(api.post(`/lessons/${lessonId}/assignments`, body)),
  update: (id, body) => payload(api.put(`/assignments/${id}`, body)),
  remove: (id) => api.delete(`/assignments/${id}`),
  submit: (id, body) => payload(api.put(`/assignments/${id}/submission`, body)),
  submissions: (id) => payload(api.get(`/assignments/${id}/submissions`)),
  grade: (submissionId, body) => payload(api.patch(`/submissions/${submissionId}/grade`, body)),
};

export const instructorApi = {
  overview: () => payload(api.get("/instructor/overview")),
  students: () => payload(api.get("/instructor/students")),
  doubts: (params) => payload(api.get("/instructor/doubts", { params })),
  submissions: (params) => payload(api.get("/instructor/submissions", { params })),
};

export const adminApi = {
  stats: () => api.get("/admin/stats"),
  activity: () => api.get("/admin/activity"),
};

export default api;
