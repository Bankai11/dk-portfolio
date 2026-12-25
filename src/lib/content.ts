// Everything the site says about you lives in this file.
// Edit the text here; the 3D scene and layout pick it up automatically.
// Source: dk_resume (2).pdf, plus the patent filing details from the previous site.

export const profile = {
  name: "Dharaneesh Kesavan",
  firstName: "Dharaneesh",
  lastName: "Kesavan",
  initials: "DK",
  shirtNumber: "11",
  role: "AI Engineer",
  focus: "Backend Systems & LLM Applications",
  tagline: "I build asynchronous Python backends and LLM applications.",
  status: "Open to software engineering opportunities",
  location: "Tiruchirappalli, Tamil Nadu",
  resume: "/dharaneesh-kesavan-resume.pdf",
};

export const education = {
  degree: "B.Tech — Computer Science & Business Systems",
  school: "M. Kumarasamy College of Engineering (Anna University)",
  year: "Expected March 2027",
  grade: "CGPA 7.36 / 10",
  note: "Final-year student building asynchronous Python backends and LLM applications with FastAPI, PostgreSQL, Redis and Docker.",
};

export type Project = {
  title: string;
  label: string;
  year: string;
  description: string;
  highlight: string;
  tech: string[];
  link: { label: string; href: string };
  screenshot: string | null;
};

export const projects: Project[] = [
  {
    title: "Outur AI",
    label: "AI research and outreach automation",
    year: "2026",
    description:
      "An async FastAPI and PostgreSQL pipeline that automates B2B lead discovery, scoring and email drafting. An LLM grader rejects hallucinated or weak drafts, retries once, and holds passing drafts for human approval.",
    highlight: "100+ pytest tests · CI for linting, type checks, security scans and Docker builds",
    tech: ["Python", "FastAPI", "PostgreSQL", "Redis", "ARQ", "Gemini API", "Docker"],
    link: { label: "View on GitHub", href: "https://github.com/Bankai11/outur-ai" },
    screenshot: "/projects/outur-ai.png",
  },
  {
    title: "Dependor",
    label: "npm dependency risk analyzer · published patent application",
    year: "2025",
    description:
      "A CLI that assesses an npm package before installation, combining version-conflict risk, package complexity, maintainer risk and rollback difficulty. It fingerprints the archive in memory without installing or executing its code.",
    highlight: "One 0–100 risk score, before anything is installed",
    tech: ["Node.js", "JavaScript", "semver", "npm Registry API"],
    link: { label: "View on GitHub", href: "https://github.com/Bankai11/dependor" },
    screenshot: "/projects/dependor.png",
  },
  {
    title: "Wireup",
    label: "Type-safe dependency injection library · published on npm",
    year: "2026",
    description:
      "A zero-dependency TypeScript library that catches missing and circular dependencies at startup, before they can fail at runtime.",
    highlight: "50 tests · 100% coverage · zero dependencies",
    tech: ["TypeScript", "Vitest", "GitHub Actions"],
    link: { label: "View on npm", href: "https://www.npmjs.com/package/@wireupjs/core" },
    screenshot: null,
  },
  {
    title: "Egg Tray Counter",
    label: "Computer vision web app",
    year: "2026",
    description:
      "A FastAPI service and dashboard for YOLO tray detection that works on single images, whole folders and live camera streams.",
    highlight: "Images, folders and live camera streams",
    tech: ["Python", "FastAPI", "YOLO", "OpenCV"],
    link: { label: "View on GitHub", href: "https://github.com/Bankai11/egg-counter" },
    screenshot: null,
  },
];

export const patent = {
  status: "Published patent application",
  office: "India · 2026",
  number: "202641063495",
  role: "Named inventor",
  title:
    "System for pre-installation dependency analysis with behavioral fingerprinting and generative alternative synthesis.",
  summary:
    "Evaluates package metadata, dependency compatibility, behavioral fingerprints, maintainer health and rollback complexity before installation — and can synthesize native-code alternatives to reduce dependency usage. Related project: Dependor.",
  facts: [
    { label: "Filed", value: "20 May 2026" },
    { label: "Published", value: "29 May 2026" },
    { label: "Claims", value: "05" },
    { label: "Journal", value: "22 / 2026" },
  ],
};

export type Internship = {
  company: string;
  role: string;
  period: string;
  place: string;
  points: string[];
  website: string;
  logo: string | null;
  initials: string;
};

// Oldest first: the ball travels through them in order.
export const internships: Internship[] = [
  {
    company: "Shalom Infotech",
    role: "Software Engineering Intern",
    period: "May — Jun 2025",
    place: "Trichy, India",
    points: ["Built responsive HTML5, CSS3 and JavaScript interfaces, debugged UI defects and supported a database migration."],
    website: "https://www.shalominfotech.com",
    logo: null,
    initials: "SI",
  },
  {
    company: "eQuadriga Software",
    role: "Backend & Security Research Intern",
    period: "Dec 2025 — Jan 2026",
    place: "Trichy, India",
    points: [
      "Developed internal Python backend modules with database integration, refined through weekly peer code reviews.",
      "Researched DeFi security risks and common classes of smart-contract vulnerabilities.",
    ],
    website: "https://www.equadriga.com",
    logo: "/companies/equadriga.ico",
    initials: "eQ",
  },
  {
    company: "Codegnan IT Solutions",
    role: "Python Backend Developer Intern",
    period: "Feb — Apr 2026",
    place: "Remote",
    points: [
      "Developed Python REST APIs exposing CRUD operations on a SQL database.",
      "Refactored backend code into smaller reusable modules, collaborating through Git.",
    ],
    website: "https://codegnan.com",
    logo: "/companies/codegnan.ico",
    initials: "CG",
  },
];

export const certifications = [
  { issuer: "Fortinet", title: "NSE 6 — Secure Networking", date: "Sep 2026", detail: "Validation No. 3934065911DK" },
  { issuer: "Fortinet", title: "NSE 4 — FortiOS", date: "Jul 2026", detail: "Validation No. 3100693284DK" },
  { issuer: "Wipro TalentNext", title: "Java Full Stack", date: "Jul — Oct 2026", detail: null },
];

export const skillGroups = [
  { label: "Languages", items: ["Python", "SQL", "JavaScript", "TypeScript", "Java"] },
  { label: "Backend", items: ["FastAPI", "REST APIs", "SQLAlchemy", "Pydantic", "Alembic", "Node.js", "Spring Boot"] },
  { label: "AI systems", items: ["LLM applications", "Gemini API", "Structured JSON output", "LLM evaluation", "YOLO", "OpenCV"] },
  { label: "Data, DevOps & testing", items: ["PostgreSQL", "MySQL", "Redis", "ARQ", "Docker", "Git", "GitHub Actions CI/CD", "pytest", "Postman"] },
];

export const contacts = [
  { kind: "email", label: "Email", value: "dharaneeshk89@gmail.com", href: "mailto:dharaneeshk89@gmail.com" },
  { kind: "linkedin", label: "LinkedIn", value: "dharaneeshlinkk", href: "https://www.linkedin.com/in/dharaneeshlinkk/" },
  { kind: "instagram", label: "Instagram", value: "@dkn3z", href: "https://www.instagram.com/dkn3z" },
  { kind: "github", label: "GitHub", value: "Bankai11", href: "https://github.com/Bankai11" },
  { kind: "whatsapp", label: "WhatsApp", value: "+91 90191 45349", href: "https://wa.me/919019145349" },
] as const;
