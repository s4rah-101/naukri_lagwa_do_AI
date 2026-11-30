import { STATUS } from "./colors";

export const APP_NAME = "Naukri Lagwa Do";

// `hi` is a short Devanagari tag shown next to the English name
export const PERSONAS = [
  { id: "hr_didi", emoji: "👩‍💼", name: "HR Professional", hi: "दीदी", tagline: "Warm, sharp and straight to the point" },
  { id: "mummy", emoji: "👩‍🍳", name: "Mom Mode", hi: "माँ", tagline: "Loving, dramatic, brutally honest" },
  { id: "sharma_ji", emoji: "👨‍🦳", name: "Sharma Ji", hi: "शर्मा जी", tagline: "Compares you to his son. Helpfully." },
  { id: "bhaiya", emoji: "😎", name: "Senior Mentor", hi: "भैया", tagline: "Relaxed, practical insider tips" },
];

export const INTERVIEWERS = [
  { id: "hr_uncle", emoji: "🧓", name: "HR Manager", tagline: "Mass recruiter. Notice period, CTC, relocation." },
  { id: "startup_founder", emoji: "🚀", name: "Startup Founder", tagline: "Bengaluru startup energy. Ownership and speed." },
  { id: "bigtech_panel", emoji: "🧠", name: "Big Tech Panel", tagline: "Depth, trade-offs, STAR answers." },
];

export const LOADING_LINES = [
  "Ramesh Uncle is putting on his reading glasses…",
  "Reading your resume the way an ATS would…",
  "Counting keywords against the target role…",
  "Looking for numbers that prove your impact…",
  "Checking which skills the role expects…",
  "Sketching projects that would close the gaps…",
  "Drafting interview questions from your own projects…",
  "Double-checking every suggestion before you see it…",
];

export const RECRUITER_LOADING_LINES = [
  "Sorting the pile of resumes…",
  "Matching every resume against the JD, by meaning not just keywords…",
  "Weighing skills, experience and resume quality…",
  "Writing recruiter notes for each candidate…",
  "Spotting duplicate resumes…",
];

// verdict tiers come from the backend ATS scorer
export const TIERS = {
  pakki: { color: STATUS.good, label: "Interview-ready", icon: "🎉" },
  shortlist: { color: "#4fb0a5", label: "Shortlist-ready", icon: "👍" },
  mehnat: { color: STATUS.warning, label: "Needs polish", icon: "💪" },
  danger: { color: STATUS.critical, label: "Needs work", icon: "🛠️" },
};

export const RECOMMENDATION = {
  "Strong Hire": { color: STATUS.good, icon: "🔥" },
  Hire: { color: "#4fb0a5", icon: "✅" },
  Maybe: { color: STATUS.warning, icon: "🤔" },
  "No Hire": { color: STATUS.critical, icon: "✋" },
};

export const SEVERITY = {
  high: { color: STATUS.critical, label: "High" },
  medium: { color: STATUS.warning, label: "Medium" },
  low: { color: "#8a8474", label: "Low" },
};

export const CANDIDATE_STATUS = {
  new: { label: "New", cls: "bg-zinc-800 text-zinc-300" },
  shortlisted: { label: "Shortlisted", cls: "bg-green-500/15 text-green-400" },
  on_hold: { label: "On hold", cls: "bg-yellow-500/15 text-yellow-300" },
  rejected: { label: "Rejected", cls: "bg-red-500/15 text-red-400" },
};

export function scoreColor(score) {
  if (score >= 85) return STATUS.good;
  if (score >= 70) return "#4fb0a5";
  if (score >= 50) return STATUS.warning;
  return STATUS.critical;
}
