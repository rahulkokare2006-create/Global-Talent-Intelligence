/**
 * Centralized FastAPI service layer aligned with `docs/API_CONTRACTS.md`.
 * Member 2's `rankingApi` is live under `/api/v1/ranking/*`.
 */

import { apiRequest } from "./client";
import { rankingApi } from "../modules/ranking/rankingApi";

export { rankingApi };

export const systemService = {
  getHealth: () => apiRequest("/health"),
  listUsers: () => apiRequest("/api/v1/users"),
};

export const assessmentService = {
  getStatus: () => apiRequest("/api/v1/assessment/status"),
};

export const professionalService = {
  getStatus: () => apiRequest("/api/v1/professional/status"),
};

export const recruitmentService = {
  getStatus: () => apiRequest("/api/v1/recruitment/status"),
};
