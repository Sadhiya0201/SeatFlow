
const API_BASE_URL = "http://localhost:5000/api";

export async function apiRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...options.headers,
  };

  // Set JSON content type only for non-FormData requests.
  // For FormData, the browser automatically adds the multipart boundary.
  if (options.body && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  const data = await response.json().catch(() => ({
    success: false,
    message: "Invalid server response",
  }));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}
