const COLORS = {
  primary: "#0f1525",
  secondary: "#1e2840",
  accent: "#d9733a",
  success: "#5e9f55",
  danger: "#c85640",

  background: "#0f1525",
  surface: "#161e31",

  text: "#f7f2e9",
  muted: "#aea697",

  border: "rgba(205,165,87,0.14)",
};

// Chart tokens for the indigo #161e31 surface: terracotta, teal, indigo, turmeric.
// Categorical slots are assigned in this fixed order, never cycled.
export const CHART = {
  single: "#d9733a", // single-series marks use terracotta
  series: ["#d9733a", "#4fb0a5", "#8592dd", "#d8ae52"],
  grid: "rgba(205,165,87,0.09)",
  axis: "#8a8474",
  text: "#e4ddd0",
  muted: "#aea697",
  surface: "#161e31",
};

// Reserved status palette: always paired with an icon/label, never used as a series colour.
export const STATUS = {
  good: "#7dbb72",
  warning: "#d8ae52",
  serious: "#e58d50",
  critical: "#de735e",
};

export default COLORS;
