const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

/**
 * Shared fetch wrapper for Global-Talent-Intelligence endpoints.
 * Expects the unified `{ success, message, data, error }` JSON envelope.
 */
export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    const errorMessage =
      payload?.error?.details ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }
  return payload;
}
