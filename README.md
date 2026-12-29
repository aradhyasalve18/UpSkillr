<div align="center">

# UpSkillr

**A full-stack learning platform where students ask doubts in a live chat, instructors answer with files, and assignments run on fair, lecture-relative deadlines.**

React · Node.js · Express · MongoDB · Socket.io · Cloudinary · Tailwind CSS

</div>

<p align="center">
  <img src="docs/screenshots/home.png" alt="UpSkillr home page" width="860" />
</p>

---

## Why this project

Most course projects stop at "list courses, watch videos". UpSkillr is built around the part of learning that actually matters — **getting unstuck**:

- Students ask doubts **in real time**, attached to the exact lecture they're watching.
- Shy students can post **anonymously**. Classmates never see their identity — only the instructor does.
- Instructors reply with text, images, PDFs, Word documents or slides, and every reply appears instantly for everyone in the course, so common doubts are answered once.
- Assignments have deadlines such as *"within 24 hours"* that start **when the student finishes the lecture**, not on a fixed calendar date.

## Features

### For learners
| | |
|---|---|
| **Discover** | Search, filter by category and level, sort by popularity, rating or recency |
| **Learn** | Video lectures, lecture descriptions, auto-graded quizzes, one-click progress tracking |
| **Notes** | Open or download the PDFs, documents, slides and images shared for each lecture |
| **Doubts** | Live chat per course with attachments and a **“Share as: My name / Anonymous”** choice before sending |
| **Submissions** | Upload files or links, update until graded, see grade and feedback, countdown to the deadline |
| **Progress** | Dashboard with per-course progress, completion and reviews |
| **Profile** | Education (studying / completed), headline, skills, links, photo |

### For instructors
| | |
|---|---|
| **Course editor** | Create and edit a course at any time: details, **cover image** (with explicit size guidance), publish / unpublish |
| **Lectures** | Upload MP4 video (duration detected automatically), write a description, attach notes and links, build quizzes |
| **Doubts inbox** | Live feed across all courses, **real identity always visible** (anonymous posts are flagged), reply with files, mark resolved |
| **Submissions** | Define tasks with deadline (`24 h`, `48 h`, …), late policy and shared files; grade with feedback |
| **Students** | Enrollment and progress per student |
| **Credibility** | Public instructor profile with education and **certificates** (uploaded files or credential links) |

### For admins
Platform overview: users, courses, enrollments, average rating, recent activity.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, Tailwind CSS 3, Axios, lucide-react |
| Backend | Node.js, Express 4, Mongoose 8, express-validator |
| Realtime | Socket.io 4 (JWT-authenticated, room-based, per-audience payloads) |
| Storage | MongoDB for data, **Cloudinary** for files (direct signed uploads from the browser) |
| Auth | JWT, bcrypt, role-based access control (learner / instructor / admin) |

## Architecture

```mermaid
flowchart LR
  B[React SPA] -- REST + JWT --> API[Express API]
  B <-- WebSocket + JWT --> IO[Socket.io]
  API --- IO
  API --> DB[(MongoDB)]
  B -- "1. ask for signature" --> API
  B -- "2. upload file directly" --> C[(Cloudinary)]
  B -- "3. save returned URL" --> API
```

**File uploads.** The browser asks the API for a short-lived upload signature, uploads the file straight to Cloudinary (with progress), then sends only the resulting URL and metadata to the API, which stores them in MongoDB. API secrets never reach the client and large videos never pass through the server. Every stored URL is validated to be a Cloudinary delivery URL.

**Anonymous doubts, enforced on the server.** The real author is always stored. When a doubt is serialised, the API masks anonymous authors for everyone except the course instructor and the author themself — in both REST responses and Socket.io events. Each audience (instructor room, learner room, personal room) receives its own payload, so identity can't be recovered from the network traffic.

**Lecture-relative deadlines.** Completing a lecture records a timestamp on the enrollment. An assignment's deadline is `completedAt + dueInHours`, and submissions stay locked until the lecture is completed.

**Content gating.** Anonymous visitors see lecture titles and durations; videos, notes and quizzes are only sent to enrolled learners and the course owner. Quiz answer keys never leave the server — quizzes are graded by the API.

## Screenshots

| Catalog | Anonymous doubts |
|---|---|
| ![Catalog](docs/screenshots/catalog.png) | ![Doubts](docs/screenshots/doubts-anonymous.png) |
| **Instructor inbox (live)** | **Course editor & cover guidance** |
| ![Inbox](docs/screenshots/instructor-inbox.png) | ![Editor](docs/screenshots/course-editor.png) |

## Project structure

```
UpSkillr/
├── client/                     React + Vite + Tailwind
│   └── src/
│       ├── components/         ui kit, course card/cover, doubt chat, composer, uploaders, assignment panel
│       ├── context/            AuthContext (JWT session)
│       ├── hooks/              useFetch, useEnrollments, useLiveDoubts (Socket.io)
│       ├── pages/              Home, Catalog, CourseDetail, LearningPlayer, dashboards, CourseEditor, Profile …
│       ├── services/           api.js (Axios), socket.js, upload.js (Cloudinary direct upload)
│       └── utils/ constants.js
├── server/
│   ├── config/                 db, cloudinary, socket
│   ├── controllers/            auth, course, lesson, enrollment, doubt, assignment, instructor, upload, admin
│   ├── middleware/             auth (protect / authorize), validation, errors
│   ├── models/                 User, Course, Lesson, Enrollment, Doubt, Assignment, Submission
│   ├── routes/ utils/ validators/
│   ├── seed/                   demo data (npm run seed)
│   └── tests/smoke.js          end-to-end API smoke test
└── docs/screenshots/
```

## API overview

| Area | Endpoints |
|---|---|
| Auth & profile | `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` · `PUT /api/auth/profile` |
| Courses | `GET /api/courses` · `GET /api/courses/:slug` · `GET /api/courses/mine` · `POST/PUT/DELETE /api/courses` · `PATCH /api/courses/:id/publish` · `GET /api/courses/:id/reviews` |
| Lectures | `POST /api/courses/:id/lessons` · `PUT/DELETE /api/lessons/:id` · `POST /api/lessons/:id/quiz/grade` |
| Enrollent | `POST /api/enrollments` · `GET /api/enrollments/me` · `PATCH /api/enrollments/:id/lessons/:lessonId` · `POST /api/courses/:id/reviews` |
| Uploads | `POST /api/uploads/sign` |
| Doubts | `GET/POST /api/courses/:id/doubts` · `POST /api/doubts/:id/messages` · `PATCH /api/doubts/:id/status` |
| Assignments | `GET /api/courses/:id/assignments` · `POST /api/lessons/:id/assignments` · `PUT/DELETE /api/assignments/:id` · `PUT /api/assignments/:id/submission` · `GET /api/assignments/:id/submissions` · `PATCH /api/submissions/:id/grade` |
| Instructor | `GET /api/instructor/overview` · `/students` · `/doubts` · `/submissions` |
| Admin | `GET /api/admin/stats` · `/activity` |

**Socket events** — client → server: `course:join`, `course:leave`, `inbox:join` · server → client: `doubt:new`, `doubt:message`, `doubt:status`.

## Getting started

### Prerequisites
Node.js 18+, a MongoDB instance (local or Atlas) and a free [Cloudinary](https://cloudinary.com) account.

### 1. Install
```bash
git clone https://github.com/aradhyasalve18/UpSkillr.git && cd UpSkillr
cd server && npm install
cd ../client && npm install
```

### 2. Configure
```bash
# server/.env   (copy from server/.env.example)
PORT=5000
MONGO_URI=mongodb://localhost:27017/upskillr
JWT_SECRET=<long random string>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=<from Cloudinary dashboard>
CLOUDINARY_API_KEY=<from Cloudinary dashboard>
CLOUDINARY_API_SECRET=<from Cloudinary dashboard>
```
```bash
# client/.env   (optional — these are the defaults)
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

> **Cloudinary note:** to let learners open uploaded PDFs, go to *Settings → Security* and make sure **“PDF and ZIP files delivery”** is **not** restricted.

### 3. Seed demo data (optional but recommended)
```bash
cd server && npm run seed
```
Creates 6 instructors, 8 published courses with lectures and quizzes, sample assignments and reviews. All demo accounts use the password `Password@123` (override with `SEED_PASSWORD`):

| Role | Email |
|---|---|
| Learner | `learner@upskillr.dev` |
| Instructor | `meera.kulkarni@upskillr.dev` |
| Admin | `admin@upskillr.dev` |

### 4. Run
```bash
cd server && npm run dev      # API + Socket.io on :5000
cd client && npm run dev      # app on :5173
```

### 5. Test
```bash
cd server && npm run seed && npm run dev      # fresh data, server running
cd server && npm run test:smoke               # in a second terminal — 40+ end-to-end checks
```
The smoke test covers authentication, content gating, progress, quiz grading, anonymous-doubt masking over REST **and** Socket.io, deadlines, grading, upload-signing permissions and profile rules. Run it against a development database only.

## Security highlights
- Passwords hashed with bcrypt; JWT sessions; server-side role checks on every protected route
- Direct-to-Cloudinary uploads use **signed, per-purpose** parameters (allowed formats, role restrictions, folder per user); client-side size limits per purpose
- All stored file URLs are validated against the Cloudinary delivery host
- Anonymous identity masked server-side for REST and WebSocket payloads
- Quiz answer keys and lecture content never sent to unauthorised users
- Input validation and sanitisation on every write endpoint

## Roadmap
- Email / push notifications for new replies and approaching deadlines
- Lecture reordering by drag-and-drop
- Certificates of completion (PDF)
- Automated unit and integration test suite in CI