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

// the three portals a user picks between on the login page; `role` is the backend account role
export const PORTALS = [
  { role: "candidate", emoji: "🎓", label: "Candidate", blurb: "Get your resume analysed, fix it and practise interviews", canRegister: true },
  { role: "recruiter", emoji: "💼", label: "Recruiter", blurb: "Rank applicants for a job and build a shortlist", canRegister: true },
  { role: "admin", emoji: "📊", label: "Placement Cell", blurb: "Placement analytics, skill gaps and hiring trends", canRegister: false },
];

export const HOME_BY_ROLE = {
  candidate: ROUTES.candidate,
  recruiter: ROUTES.recruiter,
  admin: ROUTES.placementCell,
};
