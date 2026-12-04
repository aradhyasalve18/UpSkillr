import axios from "axios";

/**
 * Shared Axios instance for all API calls.
 *
 * Base URL points at the Express server. Set VITE_API_URL in a .env file
 * once deployed; defaults to the local dev server.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

// Attach the JWT to every outgoing request when available.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("upskillr_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle HTTP 401 (expired/invalid token) globally without clearing login-attempt errors.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    const isAuthAttempt = url.includes("/auth/login") || url.includes("/auth/register");

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem("upskillr_token");
      window.dispatchEvent(new CustomEvent("upskillr:unauthorized"));
    }

    return Promise.reject(error);
  }
);

// --- Auth (Dev 1) ---------------------------------------------------------
export const authApi = {
  login: (payload) => api.post("/auth/login", payload),
  register: (payload) => api.post("/auth/register", payload),
  me: () => api.get("/auth/me"),
};

// --- Courses & Lessons (Dev 2) --------------------------------------------
export const courseApi = {
  list: (params) => api.get("/courses", { params }),
  detail: (slug) => api.get(`/courses/${slug}`),
  create: (payload) => api.post("/courses", payload),
  update: (id, payload) => api.put(`/courses/${id}`, payload),
  publish: (id) => api.patch(`/courses/${id}/publish`),
  addLesson: (courseId, payload) => api.post(`/courses/${courseId}/lessons`, payload),
};

// --- Enrollment & Progress (Dev 3) ----------------------------------------
export const enrollmentApi = {
  enrol: (courseId) => api.post("/enrollments", { courseId }),
  completeLesson: (enrollmentId, lessonId) => api.patch(`/enrollments/${enrollmentId}/lessons/${lessonId}`),
  myEnrollments: () => api.get("/enrollments/me"),
  submitReview: (courseId, payload) => api.post(`/courses/${courseId}/reviews`, payload),
};

// --- Admin (Dev 1) ----------------------------------------------------------
export const adminApi = {
  stats: () => api.get("/admin/stats"),
  activity: () => api.get("/admin/activity"),
};

export default api;
