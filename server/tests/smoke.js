/**
 * End-to-end API smoke test:  npm run test:smoke
 * Requires: server running, database freshly seeded (npm run seed), Cloudinary env vars set (any values).
 * It creates throw-away records, so only run it against a development database.
 */
const { io } = require("socket.io-client");
const API = process.env.API_URL || "http://localhost:5000/api";
const B = API;
const ORIGIN = API.replace(/\/api\/?$/, "");
const j = async (m, p, body, tok) => {
  const r = await fetch(B + p, { method: m, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let d = null; try { d = await r.json(); } catch {}
  return { s: r.status, d };
};
const ok = (c, msg) => console.log((c ? "PASS " : "FAIL ") + msg);
(async () => {
  const login = async (email) => (await j("POST", "/auth/login", { email, password: "Password@123" })).d;
  const L = await login("learner@upskillr.dev"), I = await login("meera.kulkarni@upskillr.dev");
  const L2 = (await j("POST", "/auth/register", { name: "Shy Student", email: `shy+${Date.now()}@test.dev`, password: "Password@123", role: "learner" })).d;
  ok(L.token && I.token && L2.token, "logins/register");
  ok(L.user.profileComplete === true && L.user.profile.education.length === 1, "profile returned + complete flag");

  let r = await j("GET", "/courses?limit=50"); ok(r.d.data.courses.length >= 8, "catalog lists seeded courses");
  const slug = "react-for-production";
  r = await j("GET", "/courses/" + slug); const pub = r.d.data;
  ok(pub.lessons.length === 9 && !pub.lessons[0].content && !pub.lessons[0].videoUrl, "anonymous visitor: lessons gated (no content)");
  r = await j("GET", "/courses/" + slug, null, L.token); const learnerView = r.d.data;
  ok(learnerView.canAccessContent && learnerView.lessons[0].content, "enrolled learner sees content");
  const quizLesson = learnerView.lessons.find((l) => l.type === "assessment");
  ok(quizLesson.quiz.length === 2 && quizLesson.quiz[0].correctOptionIndex === undefined, "quiz answers hidden from learner");
  r = await j("GET", "/courses/" + slug, null, I.token); ok(r.d.data.lessons.find((l) => l.type === "assessment").quiz[0].correctOptionIndex === 1, "instructor sees answers");
  const cid = pub._id;

  // enrolment + progress (bug fix)
  r = await j("GET", "/enrollments/me", null, L.token);
  const en = r.d.find((e) => e.courseId._id === cid);
  ok(en && en.progressPercent === 22 && en.totalLessons === 9, "progress computed (2/9 = 22%) – bug fixed: " + (en && en.progressPercent));
  r = await j("PATCH", `/enrollments/${en._id}/lessons/${learnerView.lessons[2]._id}`, null, L.token);
  ok(r.s === 200 && r.d.progressPercent === 33, "complete lesson → 33%");
  r = await j("POST", `/lessons/${quizLesson._id}/quiz/grade`, { answers: [1, 1] }, L.token); ok(r.d.data.score === 2 && r.d.data.passed, "quiz grading server-side");

  // learner 2 not enrolled → blocked
  r = await j("GET", `/courses/${cid}/doubts`, null, L2.token); ok(r.s === 403, "non-enrolled learner blocked from doubts");
  r = await j("POST", "/enrollments", { courseId: cid }, L2.token); ok(r.s === 200, "learner2 enrols");

  // sockets: learner2 (will see masked), learner (author), instructor (staff)
  const mk = (tok) => new Promise((res) => { const s = io(ORIGIN, { auth: { token: tok } }); s.on("connect", () => s.emit("course:join", cid, (a) => res({ s, a }))); });
  const sI = await mk(I.token), sL1 = await mk(L.token), sL2 = await mk(L2.token);
  ok(sI.a.staff === true && sL1.a.staff === false, "socket room join (staff vs learner)");
  const got = { I: [], L1: [], L2: [] };
  sI.s.on("doubt:new", (d) => got.I.push(d)); sL1.s.on("doubt:new", (d) => got.L1.push(d)); sL2.s.on("doubt:new", (d) => got.L2.push(d));
  sI.s.on("doubt:message", (d) => got.I.push(d)); sL1.s.on("doubt:message", (d) => got.L1.push(d)); sL2.s.on("doubt:message", (d) => got.L2.push(d));

  // learner2 posts an ANONYMOUS doubt
  r = await j("POST", `/courses/${cid}/doubts`, { text: "What is a controlled component?", anonymous: true, lessonId: learnerView.lessons[3]._id, attachments: [{ name: "x.png", url: "https://res.cloudinary.com/democloud/image/upload/v1/x.png", format: "png", resourceType: "image", bytes: 10 }, { name: "evil", url: "https://evil.com/a.png" }] }, L2.token);
  ok(r.s === 201 && r.d.data.messages[0].attachments.length === 1, "doubt created; non-Cloudinary attachment rejected");
  ok(r.d.data.messages[0].author.name === "Shy Student" && r.d.data.messages[0].mine, "author sees own name + mine flag");
  const doubtId = r.d.data._id;
  await new Promise((r) => setTimeout(r, 400));
  ok(got.I[0]?.asker?.name === "Shy Student" && got.I[0].asker.anonymous === undefined || got.I[0]?.messages[0].anonymous === true, "LIVE → instructor sees real name + anonymous badge: " + got.I[0]?.asker.name);
  ok(got.L1[0]?.asker.name === "Anonymous" && !got.L1[0].asker._id && !JSON.stringify(got.L1[0]).includes("Shy Student"), "LIVE → other learner sees Anonymous, no id, no name leak");
  ok(got.L2[0]?.asker.name === "Shy Student" && got.L2[0].mine, "LIVE → author gets personalised copy");
  r = await j("GET", `/courses/${cid}/doubts`, null, L.token);
  ok(JSON.stringify(r.d).includes("Shy Student") === false && r.d.data[0].asker.name === "Anonymous", "REST list masks anonymous for other learners");
  r = await j("GET", "/instructor/doubts", null, I.token); ok(r.d.data[0].asker.name === "Shy Student" && r.d.data[0].status === "open", "instructor inbox shows real identity");

  // instructor replies
  got.I.length = got.L1.length = got.L2.length = 0;
  r = await j("POST", `/doubts/${doubtId}/messages`, { text: "It's an input whose value React controls via state." }, I.token);
  ok(r.s === 201 && r.d.data.status === "answered", "instructor reply → answered");
  await new Promise((r) => setTimeout(r, 400));
  ok(got.L1[0]?.asker.name === "Anonymous" && got.L2[0]?.asker.name === "Shy Student" && got.L2[0].messages[0].mine === true, "reply broadcast keeps masking (owner still gets mine)");
  r = await j("POST", `/courses/${cid}/doubts`, { text: "x" }, I.token); ok(r.s === 403, "instructor cannot open a doubt as a student");

  // assignments + deadline
  r = await j("GET", `/courses/${cid}/assignments`, null, L.token); const a = r.d.data[0];
  ok(a.unlocked && a.deadlineAt && new Date(a.deadlineAt) > new Date(), "assignment unlocked with deadline (24h after lecture): " + a.deadlineAt);
  r = await j("PUT", `/assignments/${a._id}/submission`, { note: "done", links: [{ title: "repo", url: "https://github.com/x/y" }], files: [] }, L.token); ok(r.s === 201 || r.s === 200, "learner submits");
  r = await j("PUT", `/assignments/${a._id}/submission`, { note: "done v2" }, L2.token); ok(r.s === 403, "learner2 blocked (lecture not completed)");
  r = await j("GET", `/assignments/${a._id}/submissions`, null, I.token); ok(r.d.data.submissions.length === 1, "instructor sees submission");
  r = await j("PATCH", `/submissions/${r.d.data.submissions[0]._id}/grade`, { grade: 18, feedback: "Nice" }, I.token); ok(r.d.data.status === "graded", "grading works");
  r = await j("PUT", `/assignments/${a._id}/submission`, { note: "again" }, L.token); ok(r.s === 409, "cannot resubmit after grading");

  // instructor CRUD + uploads
  r = await j("POST", "/uploads/sign", { purpose: "cover" }, I.token); ok(r.d.data.signature && r.d.data.allowedFormats, "cover upload signature issued");
  r = await j("POST", "/uploads/sign", { purpose: "cover" }, L.token); ok(r.s === 403, "learner cannot sign cover upload");
  r = await j("POST", "/uploads/sign", { purpose: "submission" }, L.token); ok(r.s === 200, "learner can sign submission upload");
  r = await j("POST", "/courses", { title: "My New Course", tagline: "t", category: "Design", coverImage: "https://res.cloudinary.com/democloud/image/upload/v1/c.jpg", coverPublicId: "c" }, I.token); ok(r.s === 201 && r.d.data.coverImage, "course created with cover");
  const nid = r.d.data._id;
  r = await j("POST", `/courses/${nid}/lessons`, { title: "L1", duration: "1h 10m", videoUrl: "https://res.cloudinary.com/democloud/video/upload/v1/v.mp4", resources: [{ title: "Notes", type: "pdf", url: "https://res.cloudinary.com/democloud/image/upload/v1/n.pdf", format: "pdf", bytes: 5 }, { title: "Bad", url: "https://evil.com/a.pdf" }] }, I.token);
  ok(r.s === 201 && r.d.data.resources.length === 2 && r.d.data.resources[1].type === "link", "lesson w/ video + notes (external → link type)");
  const lid = r.d.data._id;
  r = await j("PUT", `/lessons/${lid}`, { content: "Description", videoUrl: "", duration: "30m", resources: [] }, I.token); ok(r.s === 200 && r.d.data.resources.length === 0, "instructor edits lecture any time (clear video + notes): " + r.s);
  r = await j("GET", `/courses/${slug}`, null, I.token);
  r = await j("PATCH", `/courses/${nid}/publish`, null, I.token); ok(r.d.data.status === "published", "publish");
  r = await j("GET", `/courses/${slug}`, null, I.token); 
  r = await j("GET", "/instructor/overview", null, I.token); ok(r.d.data.courses >= 3 && r.d.data.openDoubts >= 0, "overview " + JSON.stringify(r.d.data));
  r = await j("GET", "/instructor/students", null, I.token); ok(r.d.data.length >= 2, "students list " + r.d.data.length);
  r = await j("PUT", "/auth/profile", { name: "Shy S", profile: { headline: "Student", education: [{ level: "B.Tech", institution: "FCRCE", status: "studying", startYear: 2024, endYear: 2028 }], certificates: [{ title: "hack" }], avatarUrl: "http://evil/x.png" } }, L2.token);
  ok(r.d.user.profileComplete && r.d.user.profile.certificates.length === 0 && r.d.user.profile.avatarUrl === "", "profile saved; learner cannot set certificates; avatar host enforced");
  r = await j("POST", `/courses/${cid}/reviews`, { rating: 5, comment: "x" }, L.token); ok(r.s === 403, "review blocked until course complete");
  r = await j("GET", `/courses/${cid}/reviews`); ok(Array.isArray(r.d.data), "reviews list");
  r = await j("GET", "/admin/stats", null, I.token); ok(r.s === 403, "admin route protected");
  [sI, sL1, sL2].forEach((x) => x.s.close());
  process.exit(0);
})().catch((e) => { console.error("ERR", e); process.exit(1); });
