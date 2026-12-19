/**
 * FastAPI-ready API service layer aligned with `docs/API_CONTRACTS.md`.
 *
 * Member 2 (`assessment/`), Member 3 (`ranking/` & `professional/`), and
 * Member 4 (`recruitment/`) can replace mock fallbacks with live `apiRequest` calls
 * against `/api/v1/{module}` without modifying UI components.
 */

import { apiRequest } from "./client";

export const assessmentService = {
  getStatus: () => apiRequest("/api/v1/assessment/status"),
  // Future FastAPI endpoints:
  // listAssessments: () => apiRequest("/api/v1/assessment/catalog"),
  // submitAssessment: (payload) => apiRequest("/api/v1/assessment/submissions", { method: "POST", body: JSON.stringify(payload) }),
};

export const rankingService = {
  getStatus: () => apiRequest("/api/v1/ranking/status"),
  // getLeaderboard: (params) => apiRequest(`/api/v1/ranking/leaderboard?${new URLSearchParams(params)}`),
};

export const professionalService = {
  getStatus: () => apiRequest("/api/v1/professional/status"),
  // getProfile: (userId) => apiRequest(`/api/v1/professional/${userId}`),
  // listCredentials: (userId) => apiRequest(`/api/v1/professional/${userId}/credentials`),
};

export const recruitmentService = {
  getStatus: () => apiRequest("/api/v1/recruitment/status"),
  // listJobs: (params) => apiRequest(`/api/v1/recruitment/jobs?${new URLSearchParams(params)}`),
};
