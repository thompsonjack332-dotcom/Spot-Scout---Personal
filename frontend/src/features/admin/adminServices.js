/*
 * Calls to the admin moderation routes (backend/routes/admin.js).
 * The server checks that the logged-in user is an admin on every call;
 * hiding the page from regular users is only a convenience.
 */

const API_URL = import.meta.env.VITE_BACKEND_API_URL ?? "";

// Send a request with the login cookie and return the parsed JSON body.
// Throws an Error with the server's message when the request fails.
async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

// status: "pending", "approved", or undefined for every spot
export function fetchSpotsForReview(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/api/admin/spots${query}`);
}

export function approveSpot(spotID) {
  return request(`/api/admin/spots/${encodeURIComponent(spotID)}/approve`, { method: "PATCH" });
}

export function deleteSpot(spotID) {
  return request(`/api/admin/spots/${encodeURIComponent(spotID)}`, { method: "DELETE" });
}
