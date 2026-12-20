/**
 * Centralized FastAPI service layer aligned with `docs/API_CONTRACTS.md`.
 */

import { apiRequest } from "./client";
import { rankingApi } from "../modules/ranking/rankingApi";
import { professionalApi } from "../modules/professional/api";

export { rankingApi, professionalApi };
export const rankingService = rankingApi;
export const DEFAULT_RANKING_USER_ID = "11111111-1111-4111-8111-111111111111";

export const authService = {
  register: (payload) =>
    apiRequest("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    apiRequest("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  me: (userId) =>
    apiRequest("/api/v1/auth/me", {
      headers: userId ? { "X-User-Id": userId } : {},
    }),
};

export const fileService = {
  upload: (file, category = "general", isPublic = false) => {
    const form = new FormData();
    form.append("file", file);
    form.append("category", category);
    form.append("is_public", String(Boolean(isPublic)));
    return apiRequest("/api/v1/files/upload", {
      method: "POST",
      body: form,
    });
  },
  listMine: (category = "") =>
    apiRequest(`/api/v1/files/me${category ? `?category=${encodeURIComponent(category)}` : ""}`),
  remove: (fileId) =>
    apiRequest(`/api/v1/files/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
    }),
};

export const socialService = {
  getFeed: (postType = "") =>
    apiRequest(`/api/v1/social/feed${postType ? `?post_type=${encodeURIComponent(postType)}` : ""}`),
  createPost: (payload) =>
    apiRequest("/api/v1/social/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updatePost: (postId, payload) =>
    apiRequest(`/api/v1/social/posts/${encodeURIComponent(postId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deletePost: (postId) =>
    apiRequest(`/api/v1/social/posts/${encodeURIComponent(postId)}`, {
      method: "DELETE",
    }),
  toggleLike: (postId) =>
    apiRequest(`/api/v1/social/posts/${encodeURIComponent(postId)}/like`, {
      method: "POST",
    }),
  addComment: (postId, content) =>
    apiRequest(`/api/v1/social/posts/${encodeURIComponent(postId)}/comments`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  searchPeople: (q = "", role = "") => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (role) params.set("role", role);
    const qs = params.toString();
    return apiRequest(`/api/v1/social/people${qs ? `?${qs}` : ""}`);
  },
  getConnections: () => apiRequest("/api/v1/social/connections"),
  requestConnection: (recipientId) =>
    apiRequest("/api/v1/social/connections/request", {
      method: "POST",
      body: JSON.stringify({ recipient_id: recipientId }),
    }),
  respondConnection: (connectionId, action) =>
    apiRequest(`/api/v1/social/connections/${encodeURIComponent(connectionId)}/respond`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }),
  toggleFollow: (targetUserId) =>
    apiRequest(`/api/v1/social/follow/${encodeURIComponent(targetUserId)}`, {
      method: "POST",
    }),
};

export const notificationsService = {
  list: () => apiRequest("/api/v1/notifications"),
  markRead: (notificationId) =>
    apiRequest(`/api/v1/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: "POST",
    }),
  markAllRead: () =>
    apiRequest("/api/v1/notifications/read-all", {
      method: "POST",
    }),
};

export const studentService = {
  getProfile: (userId) => apiRequest(`/api/v1/student/profile/${encodeURIComponent(userId)}`),
  updateProfile: (payload) =>
    apiRequest("/api/v1/student/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  listItems: (itemType = "", userId = "") => {
    const params = new URLSearchParams();
    if (itemType) params.set("item_type", itemType);
    if (userId) params.set("user_id", userId);
    const qs = params.toString();
    return apiRequest(`/api/v1/student/items${qs ? `?${qs}` : ""}`);
  },
  createItem: (payload) =>
    apiRequest("/api/v1/student/items", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteItem: (itemId) =>
    apiRequest(`/api/v1/student/items/${encodeURIComponent(itemId)}`, {
      method: "DELETE",
    }),
};

export const recruitmentService = {
  getStatus: () => apiRequest("/api/v1/recruitment/status"),
  getMyCompany: () => apiRequest("/api/v1/recruitment/company/me"),
  updateMyCompany: (payload) =>
    apiRequest("/api/v1/recruitment/company/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  listJobs: ({ mine = false, q = "", workType = "" } = {}) => {
    const params = new URLSearchParams();
    if (mine) params.set("mine", "true");
    if (q) params.set("q", q);
    if (workType) params.set("work_type", workType);
    const qs = params.toString();
    return apiRequest(`/api/v1/recruitment/jobs${qs ? `?${qs}` : ""}`);
  },
  getJob: (jobId) => apiRequest(`/api/v1/recruitment/jobs/${encodeURIComponent(jobId)}`),
  createJob: (payload) =>
    apiRequest("/api/v1/recruitment/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateJob: (jobId, payload) =>
    apiRequest(`/api/v1/recruitment/jobs/${encodeURIComponent(jobId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteJob: (jobId, force = false) =>
    apiRequest(`/api/v1/recruitment/jobs/${encodeURIComponent(jobId)}${force ? "?force=true" : ""}`, {
      method: "DELETE",
    }),
  applyToJob: (jobId, coverNote = "") =>
    apiRequest(`/api/v1/recruitment/jobs/${encodeURIComponent(jobId)}/apply`, {
      method: "POST",
      body: JSON.stringify({ cover_note: coverNote }),
    }),
  getJobCandidates: (jobId, blind = true) =>
    apiRequest(`/api/v1/recruitment/jobs/${encodeURIComponent(jobId)}/candidates?blind=${blind ? "true" : "false"}`),
  listMyApplications: () => apiRequest("/api/v1/recruitment/applications/me"),
  listRecruiterApplications: (jobId = "", blind = true) => {
    const params = new URLSearchParams({ blind: blind ? "true" : "false" });
    if (jobId) params.set("job_id", jobId);
    return apiRequest(`/api/v1/recruitment/applications?${params.toString()}`);
  },
  updateApplicationStatus: (applicationId, payload) =>
    apiRequest(`/api/v1/recruitment/applications/${encodeURIComponent(applicationId)}/status`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  respondInterview: (applicationId, action, note = "") =>
    apiRequest(`/api/v1/recruitment/applications/${encodeURIComponent(applicationId)}/respond`, {
      method: "POST",
      body: JSON.stringify({ action, note }),
    }),
};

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
