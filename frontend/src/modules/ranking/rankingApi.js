import { apiRequest } from "../../api/client";

const BASE = "/api/v1/ranking";

/**
 * Centralized API wrapper for Member 2's Ranking & AI Engines (`ranking/router.py`).
 * All responses follow `{ success, message, data, error }`.
 */
export const rankingApi = {
  getStatus: () => apiRequest(`${BASE}/status`),

  getLeaderboard: ({
    board = "student",
    goalRole = "",
    skill = "",
    language = "",
    page = 1,
    pageSize = 20,
  } = {}) => {
    const params = new URLSearchParams({
      board,
      page: String(page),
      page_size: String(pageSize),
    });
    if (goalRole) params.set("goal_role", goalRole);
    if (skill) params.set("skill", skill);
    if (language) params.set("language", language);
    return apiRequest(`${BASE}/leaderboard?${params.toString()}`);
  },

  getUserPoints: (userId) => apiRequest(`${BASE}/points/${encodeURIComponent(userId)}`),

  getUserSummary: (userId) => apiRequest(`${BASE}/summary/${encodeURIComponent(userId)}`),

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

  listChallenges: (skill = "") => {
    const qs = skill ? `?skill=${encodeURIComponent(skill)}` : "";
    return apiRequest(`${BASE}/challenges${qs}`);
  },

  evaluateChallenge: (payload) =>
    apiRequest(`${BASE}/challenges/evaluate`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  startAdaptiveSession: (payload) =>
    apiRequest(`${BASE}/adaptive/start`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  submitAdaptiveAnswer: (payload) =>
    apiRequest(`${BASE}/adaptive/answer`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  runFairnessProbe: () => apiRequest(`${BASE}/fairness-probe`),
};
