import { apiRequest } from "../../api/client";

const BASE = "/api/v1/professional";

function withUser(userId, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (userId) {
    headers["X-User-Id"] = userId;
  }
  return { ...options, headers };
}

function qs(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.set(k, String(v));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : "";
}

export const professionalApi = {
  // Dashboard
  getDashboard: (userId) => apiRequest(`${BASE}/dashboard/${userId}`, withUser(userId)),

  // Profile
  getProfile: (userId) => apiRequest(`${BASE}/profiles/${userId}`, withUser(userId)),
  getPublicProfile: (userId) => apiRequest(`${BASE}/profiles/${userId}/public`),
  upsertProfile: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}`, withUser(userId, { method: "PUT", body: JSON.stringify(payload) })),
  patchProfile: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}`, withUser(userId, { method: "PATCH", body: JSON.stringify(payload) })),

  // Experience
  listExperiences: (userId) => apiRequest(`${BASE}/profiles/${userId}/experiences`, withUser(userId)),
  createExperience: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/experiences`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  updateExperience: (userId, id, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/experiences/${id}`, withUser(userId, { method: "PUT", body: JSON.stringify(payload) })),
  deleteExperience: (userId, id) =>
    apiRequest(`${BASE}/profiles/${userId}/experiences/${id}`, withUser(userId, { method: "DELETE" })),

  // Education
  listEducations: (userId) => apiRequest(`${BASE}/profiles/${userId}/educations`, withUser(userId)),
  createEducation: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/educations`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  updateEducation: (userId, id, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/educations/${id}`, withUser(userId, { method: "PUT", body: JSON.stringify(payload) })),
  deleteEducation: (userId, id) =>
    apiRequest(`${BASE}/profiles/${userId}/educations/${id}`, withUser(userId, { method: "DELETE" })),

  // Certifications
  listCertifications: (userId) => apiRequest(`${BASE}/profiles/${userId}/certifications`, withUser(userId)),
  createCertification: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/certifications`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  updateCertification: (userId, id, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/certifications/${id}`, withUser(userId, { method: "PUT", body: JSON.stringify(payload) })),
  deleteCertification: (userId, id) =>
    apiRequest(`${BASE}/profiles/${userId}/certifications/${id}`, withUser(userId, { method: "DELETE" })),

  // Skills
  listSkills: (userId) => apiRequest(`${BASE}/profiles/${userId}/skills`, withUser(userId)),
  createSkill: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/skills`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  updateSkill: (userId, id, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/skills/${id}`, withUser(userId, { method: "PUT", body: JSON.stringify(payload) })),
  deleteSkill: (userId, id) =>
    apiRequest(`${BASE}/profiles/${userId}/skills/${id}`, withUser(userId, { method: "DELETE" })),

  // Portfolio
  listPortfolio: (userId) => apiRequest(`${BASE}/profiles/${userId}/portfolio`, withUser(userId)),
  createProject: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/portfolio`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  updateProject: (userId, id, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/portfolio/${id}`, withUser(userId, { method: "PUT", body: JSON.stringify(payload) })),
  deleteProject: (userId, id) =>
    apiRequest(`${BASE}/profiles/${userId}/portfolio/${id}`, withUser(userId, { method: "DELETE" })),

  // Resumes
  downloadResume: async (userId, downloadUrl) => {
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL || ""}${downloadUrl}`,
      { headers: { "X-User-Id": userId } }
    );

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const payload = await response.json();
        message = payload?.error?.details || payload?.message || message;
      } catch {
        // Keep the HTTP status message when the response is not JSON.
      }
      throw new Error(message);
    }

    return response.blob();
  },
  listResumes: (userId) => apiRequest(`${BASE}/profiles/${userId}/resumes`, withUser(userId)),
  createResumeLink: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/resumes/link`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  uploadResume: (userId, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/resumes/upload`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  updateResume: (userId, id, payload) =>
    apiRequest(`${BASE}/profiles/${userId}/resumes/${id}`, withUser(userId, { method: "PUT", body: JSON.stringify(payload) })),
  setDefaultResume: (userId, id) =>
    apiRequest(`${BASE}/profiles/${userId}/resumes/${id}/set-default`, withUser(userId, { method: "POST" })),
  deleteResume: (userId, id) =>
    apiRequest(`${BASE}/profiles/${userId}/resumes/${id}`, withUser(userId, { method: "DELETE" })),

  // Students & Opportunities
  browseStudents: (params) => apiRequest(`${BASE}/students${qs(params)}`),
  getStudentDetail: (studentId) => apiRequest(`${BASE}/students/${studentId}`),
  listOpportunities: () => apiRequest(`${BASE}/opportunities`),

  // Referrals
  listReferrals: (userId, params) => apiRequest(`${BASE}/referrals${qs(params)}`, withUser(userId)),
  createReferral: (userId, payload) =>
    apiRequest(`${BASE}/referrals`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  updateReferralStatus: (userId, id, payload) =>
    apiRequest(`${BASE}/referrals/${id}/status`, withUser(userId, { method: "PATCH", body: JSON.stringify(payload) })),

  // Mentorship
  listMentors: (search) => apiRequest(`${BASE}/mentors${qs({ search })}`),
  listMentorships: (userId, params) => apiRequest(`${BASE}/mentorships${qs(params)}`, withUser(userId)),
  requestMentorship: (userId, payload) =>
    apiRequest(`${BASE}/mentorships`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  acceptMentorship: (userId, id) =>
    apiRequest(`${BASE}/mentorships/${id}/accept`, withUser(userId, { method: "POST" })),
  rejectMentorship: (userId, id, payload) =>
    apiRequest(`${BASE}/mentorships/${id}/reject`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  cancelMentorship: (userId, id) =>
    apiRequest(`${BASE}/mentorships/${id}/cancel`, withUser(userId, { method: "POST" })),
  scheduleMentorship: (userId, id, payload) =>
    apiRequest(`${BASE}/mentorships/${id}/schedule`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  completeMentorship: (userId, id, payload) =>
    apiRequest(`${BASE}/mentorships/${id}/complete`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),
  confirmMentorship: (userId, id, payload) =>
    apiRequest(`${BASE}/mentorships/${id}/confirm`, withUser(userId, { method: "POST", body: JSON.stringify(payload) })),

  // Points & Leaderboard
  getPoints: (userId, params) => apiRequest(`${BASE}/points/${userId}${qs(params)}`),
  getLeaderboard: (params) => apiRequest(`${BASE}/leaderboard${qs(params)}`),
};

export function splitCommaList(value) {
  return String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
