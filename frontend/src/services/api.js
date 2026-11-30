import axios from "axios";

export const TOKEN_KEY = "nld_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
  timeout: 5 * 60 * 1000, // batch screening with an LLM can take a while
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.includes("/api/auth/");
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.assign("/login");
    }
    return Promise.reject(err);
  },
);

export function errorMessage(err) {
  const detail = err?.response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(", ");
  if (typeof detail === "string") return detail;
  if (err?.code === "ERR_NETWORK") return "Can't reach the backend. Is the server running? (uvicorn on :8000)";
  return err?.message || "Something went wrong. Please try again.";
}

export default api;
