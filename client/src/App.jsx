import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CourseCatalog from "./pages/CourseCatalog";
import CourseDetail from "./pages/CourseDetail";
import LearningPlayer from "./pages/LearningPlayer";
import LearnerDashboard from "./pages/LearnerDashboard";
import InstructorDashboard from "./pages/InstructorDashboard";
import CourseEditor from "./pages/CourseEditor";
import InstructorDoubts from "./pages/InstructorDoubts";
import InstructorSubmissions from "./pages/InstructorSubmissions";
import AdminDashboard from "./pages/AdminDashboard";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const guard = (role, el) => <ProtectedRoute role={role}>{el}</ProtectedRoute>;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/courses" element={<CourseCatalog />} />
              <Route path="/courses/:slug" element={<CourseDetail />} />
              <Route path="/learn/:slug" element={<LearningPlayer />} />
              <Route path="/dashboard" element={guard("learner", <LearnerDashboard />)} />
              <Route path="/instructor" element={guard("instructor", <InstructorDashboard />)} />
              <Route path="/instructor/new" element={guard("instructor", <CourseEditor />)} />
              <Route path="/instructor/courses/:id/edit" element={guard("instructor", <CourseEditor />)} />
              <Route path="/instructor/doubts" element={guard("instructor", <InstructorDoubts />)} />
              <Route path="/instructor/submissions" element={guard("instructor", <InstructorSubmissions />)} />
              <Route path="/admin" element={guard("admin", <AdminDashboard />)} />
              <Route path="/profile" element={guard(undefined, <Profile />)} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
