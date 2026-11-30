export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  candidate: "/candidate",
  analysis: (id) => `/candidate/analysis/${id}`,
  recruiter: "/recruiter",
  job: (id) => `/recruiter/jobs/${id}`,
  placementCell: "/placement-cell",
};

export const HOME_BY_ROLE = {
  candidate: ROUTES.candidate,
  recruiter: ROUTES.recruiter,
  admin: ROUTES.placementCell,
};
