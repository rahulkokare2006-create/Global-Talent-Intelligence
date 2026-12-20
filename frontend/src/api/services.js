/**
 * FastAPI-ready API service layer aligned with `docs/API_CONTRACTS.md`.
 *
 * Developer 2 (`ranking/` AI engines) is wired live to `/api/v1/ranking/*`
 * below so every Credentia page can call the same real backend engines.
 * Other modules can follow the same pattern without modifying UI components.
 */

import { apiRequest } from "./client";

const RANKING_BASE = "/api/v1/ranking";

export const DEFAULT_RANKING_USER_ID = "11111111-1111-4111-8111-111111111111";

export const assessmentService = {
  getStatus: () => apiRequest("/api/v1/assessment/status"),
};

export const rankingService = {
  getStatus: () => apiRequest(`${RANKING_BASE}/status`),

  getLeaderboard: ({ board = "student", goalRole = "", skill = "", language = "" } = {}) => {
    const params = new URLSearchParams({ board });
    if (goalRole) params.set("goal_role", goalRole);
    if (skill) params.set("skill", skill);
    if (language) params.set("language", language);
    return apiRequest(`${RANKING_BASE}/leaderboard?${params.toString()}`);
  },

  getUserPoints: (userId = DEFAULT_RANKING_USER_ID) =>
    apiRequest(`${RANKING_BASE}/points/${encodeURIComponent(userId)}`),

  getUserSummary: (userId = DEFAULT_RANKING_USER_ID) =>
    apiRequest(`${RANKING_BASE}/summary/${encodeURIComponent(userId)}`),

  recordEvent: (payload) =>
    apiRequest(`${RANKING_BASE}/events`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getJobs: () => apiRequest(`${RANKING_BASE}/jobs`),

  matchCandidates: (payload) =>
    apiRequest(`${RANKING_BASE}/match`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  assembleResume: (payload) =>
    apiRequest(`${RANKING_BASE}/resume`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  generateRoadmap: (payload) =>
    apiRequest(`${RANKING_BASE}/feedback-roadmap`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  inspectProject: (payload) =>
    apiRequest(`${RANKING_BASE}/project-check`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  analyzeGitLog: (gitLogText) =>
    apiRequest(`${RANKING_BASE}/git-log`, {
      method: "POST",
      body: JSON.stringify({ git_log_text: gitLogText }),
    }),

  listChallenges: (skill = "") =>
    apiRequest(
      `${RANKING_BASE}/challenges${skill ? `?skill=${encodeURIComponent(skill)}` : ""}`
    ),

  evaluateChallenge: (payload) =>
    apiRequest(`${RANKING_BASE}/challenges/evaluate`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  startAdaptive: (payload) =>
    apiRequest(`${RANKING_BASE}/adaptive/start`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  submitAdaptiveAnswer: (payload) =>
    apiRequest(`${RANKING_BASE}/adaptive/answer`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  runFairnessProbe: () => apiRequest(`${RANKING_BASE}/fairness-probe`),
};

export const professionalService = {
  getStatus: () => apiRequest("/api/v1/professional/status"),
};

export const recruitmentService = {
  getStatus: () => apiRequest("/api/v1/recruitment/status"),
};
