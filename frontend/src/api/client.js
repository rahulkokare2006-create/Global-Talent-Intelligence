const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export const AUTH_TOKEN_KEY = "credentia_auth_token";
export const AUTH_USER_KEY = "credentia_auth_user";

export function getAuthHeaders() {
  const headers = {};
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.user_id) {
        headers["X-User-Id"] = parsed.user_id;
      }
    }
  } catch {
    // ignore storage errors
  }
  return headers;
}

/**
 * Shared fetch wrapper for Global-Talent-Intelligence endpoints.
 * Expects the unified `{ success, message, data, error }` JSON envelope.
 */
export async function apiRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    const detailText = Array.isArray(payload?.detail)
      ? payload.detail.map((d) => d?.msg || JSON.stringify(d)).join("; ")
      : payload?.detail;
    const errorMessage =
      payload?.error?.details ||
      detailText ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }
  return payload;
}

export function resolveApiUrl(path) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE_URL}${path}`;
}
