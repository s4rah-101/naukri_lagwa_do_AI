import api from "./api";

function filesForm(files, extra = {}) {
  const form = new FormData();
  Object.entries(extra).forEach(([k, v]) => form.append(k, v));
  files.forEach((f) => form.append("files", f));
  return form;
}

export const recruiterApi = {
  createJob: ({ title, description, files }) =>
    api.post("/api/recruiter/jobs", filesForm(files, { title, description })).then((r) => r.data),
  addCandidates: (jobId, files) => api.post(`/api/recruiter/jobs/${jobId}/candidates`, filesForm(files)).then((r) => r.data),
  list: () => api.get("/api/recruiter/jobs").then((r) => r.data),
  get: (id) => api.get(`/api/recruiter/jobs/${id}`).then((r) => r.data),
  setStatus: (jobId, candidateId, status) =>
    api.patch(`/api/recruiter/jobs/${jobId}/candidates/${candidateId}`, { status }).then((r) => r.data),
  compare: (jobId, candidateIds) =>
    api.post(`/api/recruiter/jobs/${jobId}/compare`, { candidate_ids: candidateIds }).then((r) => r.data),
  ask: (jobId, question) => api.post(`/api/recruiter/jobs/${jobId}/ask`, { question }).then((r) => r.data),
  remove: (jobId) => api.delete(`/api/recruiter/jobs/${jobId}`).then((r) => r.data),
};

export const adminApi = {
  overview: (includeDemo) => api.get("/api/analytics/overview", { params: { include_demo: includeDemo } }).then((r) => r.data),
  seed: (count = 60) => api.post("/api/admin/seed", null, { params: { count } }).then((r) => r.data),
  clearSeed: () => api.delete("/api/admin/seed").then((r) => r.data),
  system: () => api.get("/api/admin/system").then((r) => r.data),
};
