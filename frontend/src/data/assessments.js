export const ASSESSMENT_CATEGORIES = [
  "All Categories",
  "Backend Engineering",
  "Databases & SQL",
  "Frontend Engineering",
  "Systems & Debugging",
  "Architecture & Communication",
];

export const ASSESSMENT_CATALOG = [
  {
    id: "asmt-sql-01",
    title: "SQL Indexing & Query Optimization",
    category: "Databases & SQL",
    type: "Practical Debugging & Adaptive",
    durationMinutes: 25,
    difficulty: "Intermediate",
    questionCount: 4,
    description:
      "Evaluate relational schema design, composite index ordering, and slow-query diagnostics.",
    targetSkill: "SQL & Relational Modeling",
  },
  {
    id: "asmt-py-02",
    title: "FastAPI Concurrency & Error Handling",
    category: "Backend Engineering",
    type: "Coding & Debugging Challenge",
    durationMinutes: 30,
    difficulty: "Intermediate",
    questionCount: 4,
    description:
      "Identify transaction leaks, race conditions, and write safe REST endpoint validation logic.",
    targetSkill: "Python & FastAPI",
  },
  {
    id: "asmt-react-03",
    title: "React State & Accessible UI Architecture",
    category: "Frontend Engineering",
    type: "Multiple-Choice & Explanation",
    durationMinutes: 20,
    difficulty: "Foundational",
    questionCount: 4,
    description:
      "Test state isolation, keyboard navigation semantics, and predictable API error rendering.",
    targetSkill: "React & TypeScript",
  },
  {
    id: "asmt-sys-04",
    title: "Production Incident Root-Cause Analysis",
    category: "Systems & Debugging",
    type: "Open-Ended & Explanation",
    durationMinutes: 35,
    difficulty: "Advanced",
    questionCount: 4,
    description:
      "Diagnose cascading timeouts under connection pool exhaustion and explain mitigation trade-offs.",
    targetSkill: "Distributed Systems",
  },
];

export const ASSESSMENT_QUESTIONS = {
  "asmt-sql-01": [
    {
      id: "q1",
      format: "Multiple-choice",
      prompt:
        "A table `applications(id, job_id, status, created_at)` has 2.4 million rows. Most queries filter by `WHERE job_id = ? AND status = ? ORDER BY created_at DESC LIMIT 20`. Which composite index avoids both full scans and an extra sort?",
      options: [
        "INDEX (created_at, status, job_id)",
        "INDEX (job_id, status, created_at DESC)",
        "INDEX (status) only",
        "Three separate single-column indexes",
      ],
      correctIndex: 1,
    },
    {
      id: "q2",
      format: "Adaptive question",
      prompt:
        "After adding `INDEX (job_id, status, created_at)`, another endpoint queries `WHERE status = 'shortlisted'` without `job_id`. Why is the composite index rarely optimal here?",
      options: [
        "SQLite cannot use an index on text columns",
        "`status` is not the leading column in the B-tree composite index",
        "`ORDER BY` disables all composite indexes",
        "Foreign keys block index reads",
      ],
      correctIndex: 1,
    },
    {
      id: "q3",
      format: "Debugging challenge",
      prompt:
        "Inspect this SQL snippet:\nSELECT user_id, COUNT(*) FROM submissions WHERE score >= 80;\nWhat bug occurs in strict SQL modes?",
      placeholder: "Explain why mixing non-aggregated user_id with COUNT(*) without GROUP BY fails or returns arbitrary rows...",
      sampleAnswer:
        "Mixing non-aggregated column `user_id` with `COUNT(*)` requires `GROUP BY user_id`; otherwise strict SQL rejects the query or SQLite returns a single indeterminate user_id.",
    },
    {
      id: "q4",
      format: "Explanation-based",
      prompt:
        "Explain in 2–4 sentences when `PRAGMA foreign_keys = ON;` must be set in SQLite and what happens if omitted.",
      placeholder: "Write your technical explanation...",
      sampleAnswer:
        "SQLite disables foreign key enforcement by default per connection. Enabling `PRAGMA foreign_keys = ON` on each new connection ensures orphaned child rows cannot be inserted or left behind.",
    },
  ],
  "asmt-py-02": [
    {
      id: "q1",
      format: "Multiple-choice",
      prompt:
        "Why is `connect_args={'check_same_thread': False}` used with SQLite and FastAPI sync endpoints?",
      options: [
        "It enables async GPU acceleration",
        "FastAPI runs sync dependencies across a threadpool, so SQLite connection objects must allow cross-thread checkout within scoped sessions",
        "It disables database transactions",
        "It encrypts the `.db` file",
      ],
      correctIndex: 1,
    },
    {
      id: "q2",
      format: "Practical coding challenge",
      prompt:
        "Write a FastAPI `get_db()` generator dependency pattern that guarantees the SQLAlchemy session closes even when an endpoint raises an HTTPException.",
      placeholder: "def get_db():\n    db = SessionLocal()\n    try:\n        yield db\n    finally:\n        db.close()",
      sampleAnswer: "Wrap `yield db` in a `try ... finally: db.close()` block.",
    },
    {
      id: "q3",
      format: "Debugging challenge",
      prompt:
        "An endpoint returns `{ 'id': 42 }` directly while other endpoints return `{ 'success': True, 'data': ... }`. What breaks on the frontend and how do you enforce consistency?",
      placeholder: "Describe schema enforcement using a shared Pydantic response envelope...",
      sampleAnswer:
        "Frontend API wrappers expecting a unified envelope fail to parse data consistently. Enforce a shared `APIResponse` Pydantic model and helper across all routers.",
    },
    {
      id: "q4",
      format: "Open-ended",
      prompt:
        "How would you keep `assessment/` and `ranking/` decoupled while sharing a single SQLite database?",
      placeholder: "Explain shared user_id foreign keys, domain table prefixes, and service boundaries...",
      sampleAnswer:
        "Use domain-prefixed tables (`assessment_*`, `ranking_*`), link via `users.user_id`, and exchange data through explicit service interfaces or API contracts.",
    },
  ],
};

export const PREVIOUS_ASSESSMENTS = [
  {
    id: "hist-1",
    title: "SQL Indexing & Query Optimization",
    date: "14 Oct 2026",
    level: 3,
    levelLabel: "Strong",
    confidence: "High Evidence Confidence (Simulated Demo)",
    score: "89 / 100",
  },
  {
    id: "hist-2",
    title: "FastAPI Concurrency & Error Handling",
    date: "29 Sep 2026",
    level: 3,
    levelLabel: "Strong",
    confidence: "High Evidence Confidence (Simulated Demo)",
    score: "86 / 100",
  },
  {
    id: "hist-3",
    title: "React State & Accessible UI Architecture",
    date: "11 Sep 2026",
    level: 2,
    levelLabel: "Working",
    confidence: "Moderate Evidence Confidence (Simulated Demo)",
    score: "74 / 100",
  },
];
