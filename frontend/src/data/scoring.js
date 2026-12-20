/**
 * Configurable Credentia Points Scoring Rules & Transaction Ledger Helpers.
 *
 * Rules:
 * - Points accumulate continuously with NO artificial overall cap.
 * - Only `Verified` items earn verified points (`Pending`, `Under Review`, `Rejected` = 0).
 * - Duplicate point awards for the same evidence `id` are prevented.
 * - Overall ranking is computed dynamically from total verified points.
 */

export const SCORING_RULES = {
  "Verified Certificate": 100,
  "Completed Course": 50,
  "Verified Project": 150,
  "GitHub Achievement": 100,
  "CodeChef Achievement": 200,
  Internship: 250,
  "Hackathon Achievement": 200,
  "Technical Achievement": 100,
};

export const INITIAL_ACHIEVEMENTS = [
  {
    id: "ach-1",
    title: "1st Place — Inter-University Systems Debugging Track",
    category: "Hackathons",
    date: "2026-04-11",
    description:
      "Diagnosed and patched 4 concurrency bottlenecks in a simulated SQLite/FastAPI service under a 3-hour deadline.",
    status: "Verified",
    pointsAwarded: 200,
    fileInfo: { name: "hackathon_winner_letter.pdf", sizeLabel: "190 KB", isImage: false },
  },
  {
    id: "ach-2",
    title: "Backend Engineering Internship — FinLedger Systems",
    category: "Internships",
    date: "2026-08-03",
    description:
      "Delivered idempotent reconciliation endpoints and 18 integration tests across a 10-week summer internship.",
    status: "Verified",
    pointsAwarded: 250,
    fileInfo: { name: "finledger_completion_letter.pdf", sizeLabel: "245 KB", isImage: false },
  },
  {
    id: "ach-3",
    title: "SQLite WAL Concurrency Technical Note",
    category: "Technical achievements",
    date: "2026-07-18",
    description:
      "Published benchmark analysis of SQLite WAL mode write-lock behavior for small production APIs.",
    status: "Pending",
    pointsAwarded: 0,
    fileInfo: null,
  },
];

export const INITIAL_POINTS_TRANSACTIONS = [
  {
    id: "pt-1",
    evidenceId: "ev-cert-1",
    title: "Relational Database Engineering & Indexing",
    category: "Verified Certificate",
    points: 100,
    status: "Verified",
    date: "2026-10-14",
  },
  {
    id: "pt-2",
    evidenceId: "ev-cert-2",
    title: "FastAPI Concurrency & Error Handling Credential",
    category: "Verified Certificate",
    points: 100,
    status: "Verified",
    date: "2026-09-29",
  },
  {
    id: "pt-3",
    evidenceId: "ev-proj-1",
    title: "QueryTrace — Slow-Query Analyzer",
    category: "Verified Project",
    points: 150,
    status: "Verified",
    date: "2026-11-12",
  },
  {
    id: "pt-4",
    evidenceId: "ev-proj-2",
    title: "CampusLab — Peer Code Review Portal",
    category: "Verified Project",
    points: 150,
    status: "Verified",
    date: "2026-06-02",
  },
  {
    id: "pt-5",
    evidenceId: "ev-int-1",
    title: "Backend Engineering Internship — FinLedger Systems",
    category: "Internship",
    points: 250,
    status: "Verified",
    date: "2026-08-03",
  },
  {
    id: "pt-6",
    evidenceId: "ev-hack-1",
    title: "1st Place — Inter-University Systems Debugging Track",
    category: "Hackathon Achievement",
    points: 200,
    status: "Verified",
    date: "2026-04-11",
  },
  {
    id: "pt-7",
    evidenceId: "ev-gh-1",
    title: "GitHub Open-Source & 412 Commits Verification",
    category: "GitHub Achievement",
    points: 100,
    status: "Verified",
    date: "2026-12-04",
  },
  {
    id: "pt-8",
    evidenceId: "ev-cc-1",
    title: "CodeChef 3★ Competitive Programming Milestone",
    category: "CodeChef Achievement",
    points: 200,
    status: "Verified",
    date: "2026-12-09",
  },
  {
    id: "pt-9",
    evidenceId: "ev-course-1",
    title: "Designing Maintainable REST APIs with FastAPI",
    category: "Completed Course",
    points: 50,
    status: "Verified",
    date: "2026-08-22",
  },
  {
    id: "pt-10",
    evidenceId: "ev-tech-1",
    title: "DBMS Lab Undergraduate Teaching Assistantship",
    category: "Technical Achievement",
    points: 100,
    status: "Verified",
    date: "2026-12-12",
  },
  {
    id: "pt-11",
    evidenceId: "ev-pending-1",
    title: "Introductory Cloud Networking Workshop",
    category: "Verified Certificate",
    points: 0,
    status: "Pending",
    date: "2026-12-15",
  },
];

/**
 * Compute running totals chronologically and prevent duplicate evidence awards.
 */
export function buildLedgerWithRunningTotal(transactions) {
  const seenVerifiedIds = new Set();
  const chronological = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
  let running = 0;

  const computed = chronological.map((tx) => {
    let awarded = 0;
    if (tx.status === "Verified" && !seenVerifiedIds.has(tx.evidenceId)) {
      seenVerifiedIds.add(tx.evidenceId);
      awarded = Number(tx.points) || 0;
    }
    running += awarded;
    return {
      ...tx,
      effectivePoints: awarded,
      runningTotal: running,
    };
  });

  return {
    totalPoints: running,
    ledger: computed.reverse(),
  };
}

/**
 * Compute dynamic overall student rank based on total verified points.
 */
export function computeDynamicStudentRank(currentStudentPoints, otherStudents) {
  const higherCount = otherStudents.filter((s) => s.totalPoints > currentStudentPoints).length;
  return higherCount + 1;
}

export const PEER_STUDENTS = [
  {
    id: "stu-rahul",
    name: "Rahul Kokare",
    initials: "RK",
    avatarColor: "#0A66C2",
    headline: "Full Stack Developer | Distributed Systems & FastAPI",
    location: "Pune, India",
    totalPoints: 8500,
    verifiedAchievementsCount: 24,
    verifiedSkillsCount: 12,
    verifiedSkills: ["Python & FastAPI", "React & TypeScript", "SQL & Relational Modeling", "Docker & CI/CD"],
    projects: ["Credentia Talent Engine", "Distributed Job Queue"],
    githubUsername: "rahulkokare2006-create",
    codechefUsername: "rahul_k_cp",
    codechefRating: "1842 (4★)",
    linkedinUrl: "https://linkedin.com/in/rahul-kokare-demo",
    pointsBreakdown: {
      Certificates: 1500,
      Courses: 600,
      Projects: 2700,
      GitHub: 1100,
      CodeChef: 1200,
      Internships: 1000,
      Hackathons: 400,
    },
  },
  {
    id: "stu-asha",
    name: "Asha Nair",
    initials: "AN",
    avatarColor: "#188038",
    headline: "Backend & Data Systems Student | Query Optimization",
    location: "Bengaluru, India",
    totalPoints: 7200,
    verifiedAchievementsCount: 19,
    verifiedSkillsCount: 10,
    verifiedSkills: ["SQL & Relational Modeling", "Python & FastAPI", "ETL Pipelines"],
    projects: ["PartitionGuard ETL", "QueryPlan Inspector"],
    githubUsername: "asha-nair-dev",
    codechefUsername: "asha_codes",
    codechefRating: "1715 (3★)",
    linkedinUrl: "https://linkedin.com/in/asha-nair-demo",
    pointsBreakdown: {
      Certificates: 1200,
      Courses: 550,
      Projects: 2250,
      GitHub: 900,
      CodeChef: 1000,
      Internships: 750,
      Hackathons: 550,
    },
  },
  {
    id: "stu-priya",
    name: "Priya Deshpande",
    initials: "PD",
    avatarColor: "#0F766E",
    headline: "Frontend & Accessibility Engineer | React + Design Systems",
    location: "Hyderabad, India",
    totalPoints: 6800,
    verifiedAchievementsCount: 17,
    verifiedSkillsCount: 9,
    verifiedSkills: ["React & TypeScript", "Web Accessibility", "UI Systems"],
    projects: ["AriaTable Library", "CampusLab UI"],
    githubUsername: "priya-deshpande-ui",
    codechefUsername: "priya_d",
    codechefRating: "1590 (2★)",
    linkedinUrl: "https://linkedin.com/in/priya-deshpande-demo",
    pointsBreakdown: {
      Certificates: 1100,
      Courses: 500,
      Projects: 2100,
      GitHub: 1000,
      CodeChef: 600,
      Internships: 1000,
      Hackathons: 500,
    },
  },
  {
    id: "stu-arjun",
    name: "Arjun Verma",
    initials: "AV",
    avatarColor: "#B7791F",
    headline: "Systems & Cloud Engineering Student | Docker & Linux",
    location: "Chennai, India",
    totalPoints: 5400,
    verifiedAchievementsCount: 14,
    verifiedSkillsCount: 8,
    verifiedSkills: ["Docker & CI/CD", "Python & FastAPI", "Linux Systems"],
    projects: ["ContainerWatch CLI", "NetTrace Monitor"],
    githubUsername: "arjun-verma-sys",
    codechefUsername: "arjun_v",
    codechefRating: "1650 (3★)",
    linkedinUrl: "https://linkedin.com/in/arjun-verma-demo",
    pointsBreakdown: {
      Certificates: 900,
      Courses: 450,
      Projects: 1800,
      GitHub: 800,
      CodeChef: 600,
      Internships: 500,
      Hackathons: 350,
    },
  },
];
