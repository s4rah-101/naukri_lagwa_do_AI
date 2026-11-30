import api from "./api";

export const candidateApi = {
  meta: () => api.get("/api/candidate/meta").then((r) => r.data),
  analyze: ({ file, targetRole, jobDescription, persona }) => {
    const form = new FormData();
    form.append("file", file);
    form.append("target_role", targetRole || "");
    form.append("job_description", jobDescription || "");
    form.append("persona", persona);
    return api.post("/api/candidate/analyze", form).then((r) => r.data);
  },
  list: () => api.get("/api/candidate/analyses").then((r) => r.data),
  get: (id) => api.get(`/api/candidate/analyses/${id}`).then((r) => r.data),
  startInterview: (id, interviewer) =>
    api.post(`/api/candidate/analyses/${id}/interview`, { interviewer }).then((r) => r.data),
  answer: (sessionId, answer) =>
    api.post(`/api/candidate/interviews/${sessionId}/answer`, { answer }).then((r) => r.data),
  rewriteBullet: (bullet, role) => api.post("/api/resume/rewrite-bullet", { bullet, role }).then((r) => r.data),
};
