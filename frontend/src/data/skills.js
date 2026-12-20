/**
 * Canonical skill identifiers aligned with backend (`ranking/scoring.py`,
 * `ranking/adaptive.py`, `ranking/challenges.py`) paired with UI display names.
 */
export const CANONICAL_SKILLS = {
  python: "Python & FastAPI",
  sql: "SQL & Relational Modeling",
  git: "Git & Version Control",
  javascript: "JavaScript & React",
  algorithms: "Algorithms & Data Structures",
  data_structures: "Data Structures",
  system_design: "System Design",
  docker: "Docker & CI/CD",
  kubernetes: "Kubernetes",
  react: "React & TypeScript",
};

export function toCanonicalSkillId(skillName) {
  const lower = String(skillName || "").trim().toLowerCase();
  if (CANONICAL_SKILLS[lower]) return lower;
  if (lower.includes("python")) return "python";
  if (lower.includes("sql")) return "sql";
  if (lower.includes("git")) return "git";
  if (lower.includes("javascript") || lower.includes("react")) return "javascript";
  if (lower.includes("algorithm")) return "algorithms";
  if (lower.includes("docker")) return "docker";
  if (lower.includes("kubernetes")) return "kubernetes";
  return lower.replace(/\s+/g, "_");
}

export function formatSkillLabel(skillId) {
  const key = toCanonicalSkillId(skillId);
  return CANONICAL_SKILLS[key] || skillId;
}
