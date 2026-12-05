const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Course = require("../models/Course");
const { getCourseAccess } = require("../utils/access");
const { serializeDoubt, idOf } = require("../utils/doubtSerializer");

let io = null;

const staffRoom = (courseId) => `course:${courseId}:staff`;
const learnerRoom = (courseId) => `course:${courseId}:learners`;

function init(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true },
  });

  // Authenticate every socket with the same JWT the REST API uses.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("name role");
      if (!user) return next(new Error("User not found"));
      socket.user = user;
      // RemoteSocket (used by fetchSockets) only exposes `data`, so keep identity there too.
      socket.data.userId = String(user._id);
      socket.data.role = user.role;
      next();
    } catch (_err) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    // Personal room: lets us send each user a copy that knows which messages are "mine".
    socket.join(`user:${socket.user._id}`);

    socket.on("course:join", async (courseId, ack) => {
      try {
        const { isStaff } = await getCourseAccess(courseId, socket.user);
        socket.join(isStaff ? staffRoom(courseId) : learnerRoom(courseId));
        ack?.({ ok: true, staff: isStaff });
      } catch (err) {
        ack?.({ ok: false, message: err.message });
      }
    });

    socket.on("course:leave", (courseId) => {
      socket.leave(staffRoom(courseId));
      socket.leave(learnerRoom(courseId));
    });

    // Instructor inbox: subscribe to every course the instructor teaches.
    socket.on("inbox:join", async (ack) => {
      try {
        if (socket.user.role === "learner") return ack?.({ ok: false });
        const filter = socket.user.role === "admin" ? {} : { instructor: socket.user._id };
        const courses = await Course.find(filter).select("_id").lean();
        courses.forEach((c) => socket.join(staffRoom(c._id)));
        ack?.({ ok: true, courses: courses.length });
      } catch (_err) {
        ack?.({ ok: false });
      }
    });
  });

  return io;
}

/**
 * Broadcast a doubt event. EVERY recipient gets their own serialisation, built for their identity:
 *   - course staff (instructor/admin) → real identities
 *   - enrolled learners               → anonymous authors masked
 *   - every recipient                 → `mine: true` on the messages they wrote
 * Personalising per user (instead of per room) is what keeps an instructor's own messages on the
 * right-hand side and a learner's own anonymous messages recognisable after live updates.
 */
async function emitDoubt(event, doubt, actor) {
  if (!io) return;
  try {
    const courseId = idOf(doubt.course);
    const recipients = new Map(); // userId -> asStaff

    const staff = await io.in(staffRoom(courseId)).fetchSockets();
    const learners = await io.in(learnerRoom(courseId)).fetchSockets();
    staff.forEach((s) => recipients.set(s.data.userId, true));
    learners.forEach((s) => recipients.has(s.data.userId) || recipients.set(s.data.userId, false));

    // The sender and the thread owner always get a copy, even if their socket never joined the course room.
    recipients.set(String(actor._id), actor.role !== "learner");
    const studentId = idOf(doubt.student);
    if (!recipients.has(studentId)) recipients.set(studentId, false);

    for (const [userId, asStaff] of recipients) {
      io.to(`user:${userId}`).emit(event, serializeDoubt(doubt, { asStaff, viewerId: userId }));
    }
  } catch (err) {
    console.error("emitDoubt failed:", err.message);
  }
}

module.exports = { init, emitDoubt };
