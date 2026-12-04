import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { authApi } from "../services/api";


const AuthContext = createContext(null);

const STORAGE_KEY = "upskillr_state_v1";
const TOKEN_KEY = "upskillr_token";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enrolments: parsed.enrolments || {},
        myCourses: Array.isArray(parsed.myCourses) ? parsed.myCourses : [],
        extraReviews: Array.isArray(parsed.extraReviews) ? parsed.extraReviews : [],
      };
    }
  } catch (e) {
    // corrupted or unavailable storage — fall through to defaults
  }
  return {
    enrolments: {}, // courseId -> { enrolledAt, completedLessonIds: [] }
    myCourses: [], // instructor-authored course drafts/published (extra to mock data)
    extraReviews: [],
  };
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // storage unavailable (private browsing, quota) — state still works in-memory
    }
  }, [state]);

  // Verify any persisted JWT on initial mount.
  useEffect(() => {
    let active = true;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      return undefined;
    }

    authApi
      .me()
      .then((res) => {
        if (active) {
          setUser(res.data?.user || null);
        }
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Sync session cleanup when Axios intercepts HTTP 401 on protected calls.
  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    };
    window.addEventListener("upskillr:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("upskillr:unauthorized", handleUnauthorized);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    const { token, user: authenticatedUser } = res.data || {};
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    setUser(authenticatedUser || null);
    return authenticatedUser;
  }, []);

  const register = useCallback(async ({ name, email, password, role }) => {
    const res = await authApi.register({ name, email, password, role });
    const { token, user: registeredUser } = res.data || {};
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    }
    setUser(registeredUser || null);
    return registeredUser;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const enrol = useCallback((courseId) => {
    setState((s) => {
      if (s.enrolments[courseId]) return s;
      return {
        ...s,
        enrolments: {
          ...s.enrolments,
          [courseId]: { enrolledAt: new Date().toISOString(), completedLessonIds: [] },
        },
      };
    });
  }, []);

  const toggleLesson = useCallback((courseId, lessonId) => {
    setState((s) => {
      const existing = s.enrolments[courseId];
      if (!existing) return s;
      const has = existing.completedLessonIds.includes(lessonId);
      const completedLessonIds = has
        ? existing.completedLessonIds.filter((id) => id !== lessonId)
        : [...existing.completedLessonIds, lessonId];
      return {
        ...s,
        enrolments: {
          ...s.enrolments,
          [courseId]: { ...existing, completedLessonIds },
        },
      };
    });
  }, []);

  const submitReview = useCallback((courseId, rating, comment, name) => {
    setState((s) => ({
      ...s,
      extraReviews: [
        ...s.extraReviews,
        {
          id: `ur-${Date.now()}`,
          courseId,
          learnerName: name || "You",
          rating,
          comment,
          date: new Date().toISOString().slice(0, 10),
        },
      ],
    }));
  }, []);

  const createCourse = useCallback((course) => {
    setState((s) => ({
      ...s,
      myCourses: [
        ...s.myCourses,
        { ...course, id: `mc-${Date.now()}`, learners: 0, rating: 0, ratingCount: 0, createdAt: new Date().toISOString() },
      ],
    }));
  }, []);

  const updateCourseStatus = useCallback((courseId, status) => {
    setState((s) => ({
      ...s,
      myCourses: s.myCourses.map((c) => (c.id === courseId ? { ...c, status } : c)),
    }));
  }, []);

  const allCourses = useMemo(() => {
    const drafted = state.myCourses.filter((c) => c.status === "published");
    return [...COURSES, ...drafted];
  }, [state.myCourses]);

  const allReviews = useMemo(() => [...REVIEWS, ...state.extraReviews], [state.extraReviews]);

  const progressFor = useCallback(
    (courseId, lessonsCount) => {
      const e = state.enrolments[courseId];
      if (!e) return { percent: 0, completed: 0, isEnrolled: false, completedLessonIds: [] };
      const completed = e.completedLessonIds.length;
      return {
        percent: lessonsCount ? Math.round((completed / lessonsCount) * 100) : 0,
        completed,
        isEnrolled: true,
        completedLessonIds: e.completedLessonIds,
      };
    },
    [state.enrolments]
  );

  const value = {
    user,
    authLoading,
    login,
    register,
    logout,
    enrol,
    toggleLesson,
    submitReview,
    createCourse,
    updateCourseStatus,
    myCourses: state.myCourses,
    enrolments: state.enrolments,
    allCourses,
    allReviews,
    progressFor,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}


// --- MOCK DATA MOVED HERE ---
// Mock catalog data for UpSkillr.
// In production these records are served by the Node/Express + MongoDB API
// described in the SRS (Users, Courses, Lessons, Enrolments collections).

export const CATEGORIES = [
  "Web Development",
  "Cloud & DevOps",
  "Data & Analytics",
  "Design",
  "Business & Product",
];

export const INSTRUCTORS = [
  {
    id: "in-01",
    name: "Meera Kulkarni",
    title: "Senior Frontend Engineer, ex-Flipkart",
    avatarColor: "#2B3A67",
    bio: "Builds design systems for a living. Teaches React the way she wishes someone had taught her — from first render to production.",
    courseIds: ["c-01", "c-05"],
  },
  {
    id: "in-02",
    name: "Rohan Deshpande",
    title: "Cloud Architect, AWS Community Builder",
    avatarColor: "#4B6B4E",
    bio: "Spent six years migrating monoliths to the cloud. Now migrates learners from 'what is a VPC' to 'why did that VPC just save my job'.",
    courseIds: ["c-02", "c-06"],
  },
  {
    id: "in-03",
    name: "Ananya Iyer",
    title: "Data Scientist, healthtech",
    avatarColor: "#B2661C",
    bio: "Turns spreadsheets into decisions. Believes every good model starts with a question worth asking twice.",
    courseIds: ["c-03"],
  },
  {
    id: "in-04",
    name: "Farhan Ali Khan",
    title: "Product Designer & Design Ops Lead",
    avatarColor: "#8493C3",
    bio: "Ten years in, still sketches on paper first. Teaches design as a way of thinking, not a stack of tools.",
    courseIds: ["c-04"],
  },
  {
    id: "in-05",
    name: "Priya Nair",
    title: "Backend Engineer, fintech infra",
    avatarColor: "#A1423A",
    bio: "Writes APIs that don't fall over at 2am. Obsessed with the boring parts — auth, retries, migrations — that actually matter.",
    courseIds: ["c-07"],
  },
  {
    id: "in-06",
    name: "Vikram Sethi",
    title: "Product Manager, B2B SaaS",
    avatarColor: "#5D8259",
    bio: "Shipped more features than he'd like to admit got cut. Teaches product thinking through the lens of things that actually failed.",
    courseIds: ["c-08"],
  },
];

const genLessons = (titles) =>
  titles.map((t, i) => ({
    id: `l-${i + 1}`,
    order: i + 1,
    title: t.title,
    type: t.type || "video",
    duration: t.duration,
    summary: t.summary,
  }));

export const COURSES = [
  {
    id: "c-01",
    slug: "react-for-production",
    title: "React for Production",
    tagline: "Component architecture, state, and shipping code that survives contact with real users.",
    category: "Web Development",
    level: "Intermediate",
    instructorId: "in-01",
    price: 0,
    language: "English",
    heroColor: "#2B3A67",
    duration: "6h 40m",
    lessonsCount: 9,
    learners: 4821,
    rating: 4.8,
    ratingCount: 612,
    updated: "2026-06-14",
    outcomes: [
      "Structure a React app that stays sane past 50 components",
      "Manage state without reaching for a global store by default",
      "Write components that are actually testable",
      "Ship a production build with confidence",
    ],
    requirements: ["Comfortable with JavaScript ES6+", "Basic HTML & CSS"],
    lessons: genLessons([
      { title: "Why component boundaries matter", duration: "18m" },
      { title: "Props, state, and the data that flows between them", duration: "24m" },
      { title: "Composition over configuration", duration: "22m" },
      { title: "Handling forms without losing your mind", duration: "31m" },
      { title: "Effects, and when not to use them", duration: "27m" },
      { title: "State management: context, reducers, and knowing which", duration: "35m" },
      { title: "Performance: memoization that actually helps", duration: "26m" },
      { title: "Testing components people will actually trust", duration: "29m" },
      { title: "Assessment: ship a feature module", duration: "40m", type: "assessment" },
    ]),
    resources: [
      { title: "Component checklist (PDF)", type: "pdf" },
      { title: "Starter repository", type: "link" },
      { title: "Style guide reference", type: "pdf" },
    ],
  },
  {
    id: "c-02",
    slug: "aws-cloud-practitioner-to-solutions-architect",
    title: "AWS: Cloud Practitioner to Solutions Architect",
    tagline: "EC2, EBS, RDS, DynamoDB and the architecture decisions behind each one.",
    category: "Cloud & DevOps",
    level: "Beginner",
    instructorId: "in-02",
    price: 0,
    language: "English",
    heroColor: "#4B6B4E",
    duration: "9h 10m",
    lessonsCount: 11,
    learners: 6104,
    rating: 4.9,
    ratingCount: 1023,
    updated: "2026-07-02",
    outcomes: [
      "Provision and secure EC2 instances with confidence",
      "Choose the right storage: EBS vs S3 vs EFS, and why",
      "Design a relational schema for RDS (MySQL & PostgreSQL)",
      "Model access patterns for DynamoDB before you need them",
      "Apply IAM least-privilege without breaking your own deploys",
    ],
    requirements: ["An AWS free-tier account", "Basic command line comfort"],
    lessons: genLessons([
      { title: "Cloud fundamentals: regions, AZs, and the shared model", duration: "20m" },
      { title: "EC2: instances, AMIs, and lifecycle", duration: "38m" },
      { title: "EBS volumes, snapshots, and recovery", duration: "26m" },
      { title: "Building a custom AMI pipeline", duration: "24m" },
      { title: "IAM: users, roles, and permission boundaries", duration: "33m" },
      { title: "RDS: MySQL setup and failover basics", duration: "29m" },
      { title: "RDS: PostgreSQL and parameter groups", duration: "25m" },
      { title: "DynamoDB: partition keys that don't hotspot", duration: "31m" },
      { title: "Wiring a Flask app to DynamoDB", duration: "34m" },
      { title: "Cost control: tags, budgets, alarms", duration: "19m" },
      { title: "Assessment: design a three-tier architecture", duration: "45m", type: "assessment" },
    ]),
    resources: [
      { title: "IAM policy simulator walkthrough (PDF)", type: "pdf" },
      { title: "Reference architecture diagrams", type: "link" },
      { title: "Cost estimation worksheet", type: "pdf" },
    ],
  },
  {
    id: "c-03",
    slug: "applied-data-analysis-with-python",
    title: "Applied Data Analysis with Python",
    tagline: "pandas, visualization, and the judgment calls that come before any model.",
    category: "Data & Analytics",
    level: "Beginner",
    instructorId: "in-03",
    price: 0,
    language: "English",
    heroColor: "#B2661C",
    duration: "7h 05m",
    lessonsCount: 8,
    learners: 3390,
    rating: 4.6,
    ratingCount: 448,
    updated: "2026-05-21",
    outcomes: [
      "Clean and reshape real-world messy data",
      "Choose the chart that answers the question, not the prettiest one",
      "Spot survivorship bias and sampling issues before they spot you",
      "Present findings a non-technical stakeholder will trust",
    ],
    requirements: ["Basic Python syntax"],
    lessons: genLessons([
      { title: "Framing the question before opening the notebook", duration: "16m" },
      { title: "pandas: indexing without the footguns", duration: "28m" },
      { title: "Cleaning: nulls, duplicates, and silent type errors", duration: "30m" },
      { title: "Joins and aggregations that actually match your data model", duration: "27m" },
      { title: "Visualization principles before matplotlib syntax", duration: "22m" },
      { title: "Building a dashboard-ready summary", duration: "25m" },
      { title: "Common statistical traps in reporting", duration: "24m" },
      { title: "Assessment: analyse and present a real dataset", duration: "50m", type: "assessment" },
    ]),
    resources: [
      { title: "Dataset pack (CSV)", type: "csv" },
      { title: "Cleaning checklist (PDF)", type: "pdf" },
    ],
  },
  {
    id: "c-04",
    slug: "product-design-foundations",
    title: "Product Design Foundations",
    tagline: "From a blank page to a flow people don't need instructions for.",
    category: "Design",
    level: "Beginner",
    instructorId: "in-04",
    price: 0,
    language: "English",
    heroColor: "#8493C3",
    duration: "5h 30m",
    lessonsCount: 7,
    learners: 2765,
    rating: 4.7,
    ratingCount: 331,
    updated: "2026-04-30",
    outcomes: [
      "Run a lightweight user flow mapping session",
      "Design with hierarchy and restraint, not decoration",
      "Prototype fast enough to test on Thursday, not next month",
      "Give and receive design critique that changes the work",
    ],
    requirements: ["No prior design tool experience needed"],
    lessons: genLessons([
      { title: "Design is a sequence of decisions", duration: "17m" },
      { title: "Mapping the user flow before the screens", duration: "23m" },
      { title: "Typography as structure, not styling", duration: "21m" },
      { title: "Wireframes that are honest about fidelity", duration: "26m" },
      { title: "Prototyping for a five-minute test", duration: "24m" },
      { title: "Running and surviving critique", duration: "19m" },
      { title: "Assessment: redesign a broken flow", duration: "35m", type: "assessment" },
    ]),
    resources: [
      { title: "Critique framework (PDF)", type: "pdf" },
      { title: "Component audit template", type: "link" },
    ],
  },
  {
    id: "c-05",
    slug: "advanced-css-and-layout-systems",
    title: "Advanced CSS & Layout Systems",
    tagline: "Grid, flexbox, and container queries — used the way they were actually designed for.",
    category: "Web Development",
    level: "Intermediate",
    instructorId: "in-01",
    price: 0,
    language: "English",
    heroColor: "#2B3A67",
    duration: "4h 15m",
    lessonsCount: 6,
    learners: 1980,
    rating: 4.5,
    ratingCount: 210,
    updated: "2026-03-11",
    outcomes: [
      "Choose grid vs flexbox without guessing",
      "Build layouts that respond to their container, not just the viewport",
      "Debug CSS specificity issues in under a minute",
    ],
    requirements: ["Basic CSS"],
    lessons: genLessons([
      { title: "The layout algorithms, briefly", duration: "15m" },
      { title: "Grid for structure", duration: "22m" },
      { title: "Flexbox for distribution", duration: "20m" },
      { title: "Container queries in practice", duration: "24m" },
      { title: "Specificity and the cascade, demystified", duration: "18m" },
      { title: "Assessment: rebuild a layout three ways", duration: "30m", type: "assessment" },
    ]),
    resources: [{ title: "Layout decision flowchart", type: "pdf" }],
  },
  {
    id: "c-06",
    slug: "kubernetes-for-application-teams",
    title: "Kubernetes for Application Teams",
    tagline: "Enough Kubernetes to deploy, debug, and sleep through the night.",
    category: "Cloud & DevOps",
    level: "Advanced",
    instructorId: "in-02",
    price: 0,
    language: "English",
    heroColor: "#4B6B4E",
    duration: "8h 20m",
    lessonsCount: 9,
    learners: 1542,
    rating: 4.8,
    ratingCount: 189,
    updated: "2026-06-28",
    outcomes: [
      "Read a manifest and know what it will actually do",
      "Debug a CrashLoopBackOff without panicking",
      "Set resource limits that don't starve your own pods",
    ],
    requirements: ["Docker basics", "A running Kubernetes cluster (kind or minikube is fine)"],
    lessons: genLessons([
      { title: "Pods, deployments, and services", duration: "26m" },
      { title: "ConfigMaps and secrets done properly", duration: "22m" },
      { title: "Ingress and routing traffic in", duration: "28m" },
      { title: "Resource requests, limits, and eviction", duration: "24m" },
      { title: "Debugging a failing rollout", duration: "31m" },
      { title: "Horizontal pod autoscaling", duration: "20m" },
      { title: "Helm, without the magic", duration: "27m" },
      { title: "Observability basics for a cluster", duration: "25m" },
      { title: "Assessment: deploy and scale a service", duration: "40m", type: "assessment" },
    ]),
    resources: [{ title: "Manifest reference sheet", type: "pdf" }],
  },
  {
    id: "c-07",
    slug: "api-design-and-authentication",
    title: "API Design & Authentication",
    tagline: "REST conventions, JWT auth, and role-based access that holds up under review.",
    category: "Web Development",
    level: "Intermediate",
    instructorId: "in-05",
    price: 0,
    language: "English",
    heroColor: "#A1423A",
    duration: "6h 00m",
    lessonsCount: 8,
    learners: 2210,
    rating: 4.7,
    ratingCount: 274,
    updated: "2026-07-09",
    outcomes: [
      "Design resource-oriented endpoints that don't fight your data model",
      "Implement JWT auth with refresh, not just access tokens",
      "Enforce role-based access at the route, not the UI",
    ],
    requirements: ["Node.js & Express basics"],
    lessons: genLessons([
      { title: "Resource modelling before routes", duration: "20m" },
      { title: "Status codes people will actually trust", duration: "16m" },
      { title: "JWT auth: access and refresh tokens", duration: "27m" },
      { title: "Role-based access control middleware", duration: "24m" },
      { title: "Validation and error shapes", duration: "22m" },
      { title: "Rate limiting and abuse basics", duration: "19m" },
      { title: "Versioning without breaking clients", duration: "18m" },
      { title: "Assessment: secure an existing API", duration: "35m", type: "assessment" },
    ]),
    resources: [{ title: "Auth flow diagram", type: "pdf" }],
  },
  {
    id: "c-08",
    slug: "product-thinking-for-engineers",
    title: "Product Thinking for Engineers",
    tagline: "Why before what — how to push back on a spec without being the blocker.",
    category: "Business & Product",
    level: "Beginner",
    instructorId: "in-06",
    price: 0,
    language: "English",
    heroColor: "#5D8259",
    duration: "3h 45m",
    lessonsCount: 6,
    learners: 1305,
    rating: 4.4,
    ratingCount: 152,
    updated: "2026-02-18",
    outcomes: [
      "Ask the question that changes the spec before you write code",
      "Scope a feature down without losing the point of it",
      "Write a one-page brief that survives contact with stakeholders",
    ],
    requirements: ["None"],
    lessons: genLessons([
      { title: "Outcomes over output", duration: "14m" },
      { title: "Reading a spec for the question behind it", duration: "18m" },
      { title: "Scoping: cutting without breaking the point", duration: "22m" },
      { title: "Writing a one-page brief", duration: "20m" },
      { title: "Saying no in a way that lands", duration: "16m" },
      { title: "Assessment: rewrite a real spec", duration: "30m", type: "assessment" },
    ]),
    resources: [{ title: "One-page brief template", type: "pdf" }],
  },
];

export const REVIEWS = [
  { id: "r-01", courseId: "c-02", learnerName: "Aditya S.", rating: 5, comment: "The DynamoDB section alone was worth it — finally understand partition keys.", date: "2026-07-20" },
  { id: "r-02", courseId: "c-02", learnerName: "Fatima R.", rating: 5, comment: "Went in knowing nothing about AWS, came out having deployed a real Flask app.", date: "2026-07-11" },
  { id: "r-03", courseId: "c-01", learnerName: "Nikhil P.", rating: 4, comment: "Solid, practical. Wanted a bit more on testing but the core content is excellent.", date: "2026-06-30" },
  { id: "r-04", courseId: "c-01", learnerName: "Sara T.", rating: 5, comment: "First course that actually explained when to use context vs a library.", date: "2026-06-02" },
  { id: "r-05", courseId: "c-03", learnerName: "Devansh K.", rating: 5, comment: "Loved the framing-the-question lesson. Changed how I approach every dataset now.", date: "2026-05-28" },
];

export const findCourse = (slug) => COURSES.find((c) => c.slug === slug);
export const findInstructor = (id) => INSTRUCTORS.find((i) => i.id === id);
export const reviewsFor = (courseId) => REVIEWS.filter((r) => r.courseId === courseId);

