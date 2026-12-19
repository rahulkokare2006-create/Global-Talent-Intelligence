export const TARGET_ROLES = [
  {
    id: "role-backend",
    title: "Production Backend Engineer (Python & Distributed Data)",
    currentReadiness: 72,
    currentSkills: [
      { name: "Python & FastAPI", level: 3, required: 3 },
      { name: "SQL & Relational Modeling", level: 3, required: 3 },
      { name: "React & TypeScript", level: 2, required: 2 },
      { name: "Docker & CI/CD", level: 1, required: 3 },
    ],
    missingSkills: [
      {
        name: "Docker & CI/CD",
        gap: "Level 1 → Level 3 required",
        reason: "Need multi-stage image builds, health checks, and automated GitHub Actions test pipelines.",
      },
      {
        name: "Apache Kafka / Event Queues",
        gap: "Unverified (Level 0 → Level 2 required)",
        reason: "Complete practical async queue assessment or verified idempotent consumer project.",
      },
      {
        name: "API Observability & Structured Logging",
        gap: "Not yet assessed (Target Level 2)",
        reason: "Demonstrate correlation IDs, latency histograms, and failure alerting.",
      },
    ],
    weeklyPlan: [
      {
        id: "wk-1",
        week: "Week 1",
        focus: "Multi-stage Dockerfiles & FastAPI Container Health Checks",
        hours: "6 hrs",
        completed: true,
      },
      {
        id: "wk-2",
        week: "Week 2",
        focus: "GitHub Actions CI Pipeline for Pytest + SQLite Integration Suites",
        hours: "6 hrs",
        completed: true,
      },
      {
        id: "wk-3",
        week: "Week 3",
        focus: "Idempotent Event Consumers & Dead-Letter Queue Patterns",
        hours: "8 hrs",
        completed: false,
      },
      {
        id: "wk-4",
        week: "Week 4",
        focus: "Take Credentia Docker & CI/CD Level 3 Practical Verification",
        hours: "4 hrs",
        completed: false,
      },
    ],
    resources: [
      {
        title: "FastAPI Production Deployment & Worker Concurrency Guide",
        type: "Technical Documentation",
        duration: "3h read + lab",
      },
      {
        title: "Designing Idempotent Background Workers with SQLite & Queues",
        type: "Architecture Case Study",
        duration: "2.5h",
      },
      {
        title: "Containerizing Python Services Without Root Privileges",
        type: "Hands-on Checklist",
        duration: "2h",
      },
    ],
    projectSuggestions: [
      {
        title: "Webhook Relay with Retry Backoff & Dead-Letter Inspector",
        skills: ["Python & FastAPI", "Docker & CI/CD", "SQL & Relational Modeling"],
        outcome: "Generates verifiable evidence for async reliability and container orchestration.",
      },
      {
        title: "Automated Schema Migration Verifier in GitHub Actions",
        skills: ["SQL & Relational Modeling", "Docker & CI/CD"],
        outcome: "Strengthens CI/CD skill level from Beginner (1) to Strong (3).",
      },
    ],
  },
  {
    id: "role-fullstack",
    title: "Full-Stack Product Engineer",
    currentReadiness: 68,
    currentSkills: [
      { name: "Python & FastAPI", level: 3, required: 3 },
      { name: "React & TypeScript", level: 2, required: 3 },
      { name: "SQL & Relational Modeling", level: 3, required: 2 },
    ],
    missingSkills: [
      {
        name: "React & TypeScript",
        gap: "Level 2 → Level 3 required",
        reason: "Demonstrate complex form state, optimistic updates, and WCAG keyboard accessibility.",
      },
      {
        name: "Frontend Integration Testing",
        gap: "Not yet assessed (Target Level 2)",
        reason: "Write deterministic component and routing flow tests.",
      },
    ],
    weeklyPlan: [
      {
        id: "fs-1",
        week: "Week 1",
        focus: "TypeScript Discriminated Unions for API Response Envelopes",
        hours: "5 hrs",
        completed: true,
      },
      {
        id: "fs-2",
        week: "Week 2",
        focus: "Accessible Dialogs, Focus Management & Keyboard Navigation",
        hours: "6 hrs",
        completed: false,
      },
      {
        id: "fs-3",
        week: "Week 3",
        focus: "Take Credentia React & TypeScript Level 3 Assessment",
        hours: "4 hrs",
        completed: false,
      },
    ],
    resources: [
      {
        title: "WAI-ARIA Authoring Practices for Enterprise Tables & Modals",
        type: "Specification Guide",
        duration: "3h",
      },
      {
        title: "Type-Safe React Query & FastAPI Contract Synchronization",
        type: "Engineering Article",
        duration: "2h",
      },
    ],
    projectSuggestions: [
      {
        title: "Accessible Multi-Filter Job Discovery Board",
        skills: ["React & TypeScript", "Python & FastAPI"],
        outcome: "Demonstrates clean URL-synced filtering and keyboard accessibility.",
      },
    ],
  },
];
