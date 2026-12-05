// Turns a populated Doubt document into JSON for a specific viewer.
//
// PRIVACY RULE: a learner may post "as Anonymous". The real author is always stored,
// but is only revealed to (a) the course instructor / admin and (b) the author themself.
// Every other learner receives { name: "Anonymous" } with NO id, so identity cannot be
// recovered from the payload.

const idOf = (v) => String(v && v._id ? v._id : v);

function serializeMessage(m, { asStaff, viewerId }) {
  const authorId = idOf(m.author);
  const mine = Boolean(viewerId) && authorId === String(viewerId);
  const isAnonymous = m.role === "learner" && Boolean(m.anonymous);
  const hidden = isAnonymous && !asStaff && !mine;

  return {
    _id: m._id,
    text: m.text,
    attachments: m.attachments || [],
    createdAt: m.createdAt,
    role: m.role,
    anonymous: isAnonymous, // lets staff / the author see the "posted anonymously" badge
    mine,
    author: hidden
      ? { name: "Anonymous", anonymous: true }
      : { _id: authorId, name: m.author?.name || "Unknown", role: m.role },
  };
}

function serializeDoubt(doubt, opts = {}) {
  const view = { asStaff: Boolean(opts.asStaff), viewerId: opts.viewerId || null };
  const messages = (doubt.messages || []).map((m) => serializeMessage(m, view));
  const first = messages[0];
  const studentId = idOf(doubt.student);

  return {
    _id: doubt._id,
    course: doubt.course && doubt.course._id ? { _id: doubt.course._id, title: doubt.course.title, slug: doubt.course.slug } : doubt.course,
    lesson: doubt.lesson && doubt.lesson._id ? { _id: doubt.lesson._id, title: doubt.lesson.title } : doubt.lesson || null,
    title: doubt.title,
    status: doubt.status,
    createdAt: doubt.createdAt,
    lastActivityAt: doubt.lastActivityAt,
    asker: first ? first.author : { name: "Unknown" },
    mine: Boolean(view.viewerId) && studentId === String(view.viewerId),
    messages,
  };
}

module.exports = { serializeDoubt, serializeMessage, idOf };
