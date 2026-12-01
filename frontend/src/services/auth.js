import api from "./api";

export const authApi = {
  login: (email, password, role) => api.post("/api/auth/login", { email, password, role }).then((r) => r.data),
  register: (body) => api.post("/api/auth/register", body).then((r) => r.data),
  demo: (role) => api.post("/api/auth/demo", { role }).then((r) => r.data),
  me: () => api.get("/api/auth/me").then((r) => r.data),
};
