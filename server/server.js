require("dotenv").config();
const http = require("http");
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const { init: initSocket } = require("./config/socket");
const authRoutes = require("./routes/authRoutes");
const courseRoutes = require("./routes/courseRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const adminRoutes = require("./routes/adminRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const doubtRoutes = require("./routes/doubtRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const instructorRoutes = require("./routes/instructorRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Core middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok" });
});

// Routes
// Note: lessonRoutes handles both /api/courses/:courseId/lessons and /api/lessons/:id.
// enrollmentRoutes.reviewRouter handles /api/courses/:courseId/reviews.
app.use("/api/auth", authRoutes);
app.use("/api/courses", lessonRoutes);
app.use("/api/courses", enrollmentRoutes.reviewRouter);
app.use("/api/courses", courseRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/instructor", instructorRoutes);
// Doubts + assignments define full paths (/courses/:id/doubts, /assignments/:id ...) under /api.
app.use("/api", doubtRoutes);
app.use("/api", assignmentRoutes);

// Error handling middleware (must be registered last)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  // Socket.io shares the HTTP server with Express (same port, same JWT auth).
  const server = http.createServer(app);
  initSocket(server);
  server.listen(PORT, () => {
    console.log(`API and Server running on port ${PORT}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  });
}

module.exports = { app, startServer };
