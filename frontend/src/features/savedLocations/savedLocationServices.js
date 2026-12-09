
const API_URL = (
  import.meta.env.VITE_BACKEND_API_URL || ""
).replace(/\/+$/, "");

const SAVED_URL = `${API_URL}/api/saved-locations`;

// Read saved locations for the current account.
export async function fetchSavedLocations() {
  const response = await fetch(SAVED_URL, {
    credentials: "include"
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Unable to load saved locations");
  }

  if (!Array.isArray(data.savedKeys)) {
    throw new Error("Invalid saved locations response");
  }

  return data.savedKeys;
}

// Save a parking spot.
export async function saveLocation(spotKey) {
  const response = await fetch(SAVED_URL, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ spotKey })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Unable to save location");
  }

  return data;
}

// Remove a saved parking spot.
export async function removeSavedLocation(spotKey) {
  const response = await fetch(
    `${SAVED_URL}/${encodeURIComponent(spotKey)}`,
    {
      method: "DELETE",
      credentials: "include"
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Unable to remove saved location");
  }

  return data;
}
//this code was made using AI and maverick checked it for bugs