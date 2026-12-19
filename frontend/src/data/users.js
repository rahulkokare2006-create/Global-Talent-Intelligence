export const SKILL_LEVEL_LABELS = {
  0: "No evidence",
  1: "Beginner",
  2: "Working",
  3: "Strong",
  4: "Advanced",
};

export const STUDENT_PROFILE = {
  user_id: "11111111-1111-4111-8111-111111111111",
  role: "Student",
  name: "Aarav Kulkarni",
  initials: "AK",
  avatarColor: "#0A66C2",
  headline: "Final-Year Computer Science Student | Backend Systems & SQL Performance",
  location: "Pune, Maharashtra, India",
  email: "aarav.kulkarni@credentia.demo",
  credentiaRank: 42,
  rankTier: "Top 4% Verified Student",
  achievementPoints: 1840,
  profileCompletion: 88,
  about:
    "Undergraduate computer science student focused on distributed backend services, relational database indexing, and clean API design. Completed two production engineering internships and verified core competencies through Credentia practical debugging and SQL assessments.",
  skills: [
    {
      name: "Python & FastAPI",
      claimedLevel: 4,
      verifiedLevel: 3,
      verified: true,
      status: "Verified",
      evidence: "Passed Practical API & Debugging Assessment (Score: 86/100, Timed Challenge)",
    },
    {
      name: "SQL & Relational Modeling",
      claimedLevel: 3,
      verifiedLevel: 3,
      verified: true,
      status: "Verified",
      evidence: "Passed Query Optimization & Schema Normalization Lab (Score: 89/100)",
    },
    {
      name: "React & TypeScript",
      claimedLevel: 3,
      verifiedLevel: 2,
      verified: true,
      status: "Verified",
      evidence: "Passed Component State & Accessibility Assessment (Score: 74/100)",
    },
    {
      name: "Docker & CI/CD",
      claimedLevel: 2,
      verifiedLevel: 1,
      verified: true,
      status: "Verified",
      evidence: "Passed Container Fundamentals Check (Score: 62/100)",
    },
    {
      name: "Apache Kafka",
      claimedLevel: 2,
      verifiedLevel: 0,
      verified: false,
      status: "Unverified Claim",
      evidence: "Self-reported only — no practical assessment or verified project submitted yet.",
    },
  ],
  projects: [
    {
      title: "QueryTrace — SQLite & PostgreSQL Slow-Query Analyzer",
      period: "Aug 2026 – Nov 2026",
      verified: true,
      summary:
        "Built a CLI and web inspector that parses EXPLAIN QUERY PLAN outputs and highlights missing composite indexes on tables above 100k rows.",
      metrics: "Reduced p95 query latency by 47% on benchmark dataset; 34 GitHub stars.",
      skills: ["Python & FastAPI", "SQL & Relational Modeling"],
    },
    {
      title: "CampusLab — Peer Code Review & Lab Submission Portal",
      period: "Jan 2026 – May 2026",
      verified: true,
      summary:
        "Designed a role-based assignment workflow used by 240 students across two operating systems lab sections.",
      metrics: "99.4% uptime during semester evaluations; automated rubric export.",
      skills: ["React & TypeScript", "Docker & CI/CD"],
    },
  ],
  education: [
    {
      institution: "Pune Institute of Computer Technology",
      degree: "B.E. in Computer Engineering",
      period: "2023 – 2027",
      details: "Coursework: Operating Systems, Database Management Systems, Computer Networks.",
    },
  ],
  internships: [
    {
      role: "Backend Engineering Intern",
      company: "FinLedger Systems",
      period: "May 2026 – Jul 2026",
      location: "Bengaluru (Hybrid)",
      verified: true,
      summary:
        "Refactored reconciliation batch endpoints in FastAPI, added idempotency keys, and wrote integration tests covering 18 edge cases.",
    },
  ],
  experience: [
    {
      role: "Undergraduate Teaching Assistant — DBMS Lab",
      company: "Department of Computer Engineering",
      period: "Aug 2025 – Present",
      summary:
        "Conducted weekly SQL indexing clinics and reviewed schema normalization assignments for 65 second-year students.",
    },
  ],
  certificates: [
    {
      title: "Relational Database Engineering & Indexing",
      issuer: "Credentia Assessment Board",
      date: "Oct 2026",
      verified: true,
    },
    {
      title: "Introductory Cloud Networking Workshop",
      issuer: "Local Tech Meetup",
      date: "Mar 2026",
      verified: false,
    },
  ],
  achievements: [
    "1st Place — Inter-University Systems Debugging Track (2026)",
    "Published technical note on SQLite WAL concurrency for small production services",
    "Mentored 12 first-year students in Git workflow and unit testing",
  ],
  credentialIds: ["CRD-2026-8841", "CRD-2026-7719", "CRD-2025-4420"],
  activitySummary: [
    "Completed SQL & Relational Modeling practical assessment (Level 3 — Strong)",
    "Published QueryTrace v1.2 benchmark report",
    "Reviewed 4 peer backend pull requests in CampusLab",
  ],
};

export const PROFESSIONAL_PROFILE = {
  user_id: "22222222-2222-4222-8222-222222222222",
  role: "Professional",
  name: "Meera Deshmukh",
  initials: "MD",
  avatarColor: "#188038",
  designation: "Senior Platform Engineer",
  company: "NavaPay Infrastructure",
  headline: "Senior Platform Engineer at NavaPay Infrastructure | High-Throughput APIs & Reliability",
  location: "Hyderabad, Telangana, India",
  email: "meera.deshmukh@credentia.demo",
  credentiaRank: 11,
  rankTier: "Top 1% Verified Professional",
  achievementPoints: 3420,
  profileCompletion: 96,
  about:
    "7+ years building resilient payment clearing APIs, observability pipelines, and developer platforms. Focused on predictable latency, zero-downtime schema migrations, and mentoring mid-level backend engineers.",
  skills: [
    {
      name: "Distributed Systems & Go/Python",
      claimedLevel: 4,
      verifiedLevel: 4,
      verified: true,
      status: "Verified",
      evidence: "Passed Production Incident & Concurrency Architecture Review (Score: 94/100)",
    },
    {
      name: "PostgreSQL & Data Architecture",
      claimedLevel: 4,
      verifiedLevel: 4,
      verified: true,
      status: "Verified",
      evidence: "Passed Zero-Downtime Migration & Locking Lab (Score: 92/100)",
    },
    {
      name: "Kubernetes & Production SRE",
      claimedLevel: 3,
      verifiedLevel: 3,
      verified: true,
      status: "Verified",
      evidence: "Passed Cluster Failure Recovery & Alerting Assessment (Score: 87/100)",
    },
    {
      name: "Technical Leadership & Mentoring",
      claimedLevel: 3,
      verifiedLevel: 3,
      verified: true,
      status: "Verified",
      evidence: "Verified 6 mentored engineers and 14 architecture design reviews",
    },
  ],
  experience: [
    {
      role: "Senior Platform Engineer",
      company: "NavaPay Infrastructure",
      period: "Apr 2023 – Present",
      location: "Hyderabad",
      summary:
        "Led core settlement gateway migration handling 1,800 req/s with 99.98% availability; cut cold-start DB connection spikes by 61%.",
    },
    {
      role: "Backend Software Engineer",
      company: "Meridian Logistics Tech",
      period: "Jul 2019 – Mar 2023",
      location: "Bengaluru",
      summary:
        "Built real-time shipment tracking ingestion workers and standardized OpenAPI contracts across 6 microservice teams.",
    },
  ],
  projects: [
    {
      title: "pg-safe-migrate — Non-blocking DDL Linter",
      period: "2025 – Present",
      verified: true,
      summary:
        "Open-source pre-commit and CI linter that flags table-locking PostgreSQL migrations before deployment.",
      metrics: "Adopted across 18 internal services; prevented 9 lock incidents in 2026.",
      skills: ["PostgreSQL & Data Architecture"],
    },
  ],
  education: [
    {
      institution: "National Institute of Technology Warangal",
      degree: "B.Tech in Information Technology",
      period: "2015 – 2019",
      details: "Graduated with First Class Honours.",
    },
  ],
  internships: [],
  certificates: [
    {
      title: "Production Reliability & Database Locking Certification",
      issuer: "Credentia Assessment Board",
      date: "Sep 2026",
      verified: true,
    },
  ],
  achievements: [
    "Reduced settlement reconciliation incident rate by 54% YoY (verified operational report)",
    "Speaker at India Systems Engineering Meetup (2025)",
  ],
  leadership: [
    "Architecture Review Board Member for 3 core payment squads (18 engineers)",
    "Incident Commander rotation lead for Tier-1 settlement services",
  ],
  mentoring: [
    "Mentored 6 junior/mid-level engineers through promotion to Senior Engineer",
    "Conducted 20+ mock system design and debugging evaluations on Credentia",
  ],
  credentialIds: ["CRD-2026-9902", "CRD-2026-5104"],
  activitySummary: [
    "Published post-mortem checklist for database connection pool exhaustion",
    "Verified Level 4 in Distributed Systems & Go/Python",
  ],
};

export const COMPANY_USER = {
  user_id: "33333333-3333-4333-8333-333333333333",
  role: "Company",
  name: "Elena Vance",
  initials: "EV",
  avatarColor: "#B7791F",
  headline: "Head of Technical Recruiting at Meridian Cloud Systems",
  location: "Bengaluru, Karnataka, India",
  email: "talent@meridiancloud.demo",
  credentiaRank: null,
  achievementPoints: 0,
  profileCompletion: 100,
};
