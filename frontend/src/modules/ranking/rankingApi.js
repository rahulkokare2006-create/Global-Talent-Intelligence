import { apiRequest } from "../../api/client";

const BASE = "/api/v1/ranking";

/**
 * Thin API wrapper for Developer 2's Ranking & AI Engines module.
 * All calls go through the shared `apiRequest` helper expecting
 * `{ success, message, data, error }`.
 */
export const rankingApi = {
  getStatus: () => apiRequest(`${BASE}/status`),

  getLeaderboard: ({ board = "student", goalRole = "", skill = "", language = "" }) => {
    const params = new URLSearchParams({ board });
    if (goalRole) params.set("goal_role", goalRole);
    if (skill) params.set("skill", skill);
    if (language) params.set("language", language);
    return apiRequest(`${BASE}/leaderboard?${params.toString()}`);
  },

  getUserPoints: (userId) => apiRequest(`${BASE}/points/${encodeURIComponent(userId)}`),

  recordEvent: (payload) =>
    apiRequest(`${BASE}/events`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getJobs: () => apiRequest(`${BASE}/jobs`),

  matchCandidates: (payload) =>
    apiRequest(`${BASE}/match`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  assembleResume: (payload) =>
    apiRequest(`${BASE}/resume`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  generateRoadmap: (payload) =>
    apiRequest(`${BASE}/feedback-roadmap`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  inspectProject: (payload) =>
    apiRequest(`${BASE}/project-check`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  analyzeGitLog: (gitLogText) =>
    apiRequest(`${BASE}/git-log`, {
      method: "POST",
      body: JSON.stringify({ git_log_text: gitLogText }),
    }),

  runFairnessProbe: () => apiRequest(`${BASE}/fairness-probe`),
};
