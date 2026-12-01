// The app ships in the "Bombay by day" paper theme (see index.css), so these JS-side tokens
// are tuned for ink-on-cream. They feed SVG/Recharts props, which can't read the CSS theme.
const COLORS = {
  primary: "#f4ebdd",
  secondary: "#f7eddc",
  accent: "#c8372d",
  success: "#4a7c3a",
  danger: "#a74130",

  background: "#f4ebdd",
  surface: "#fffaf1",

  text: "#1e1a17",
  muted: "#5f5449",

  border: "rgba(30,26,23,0.14)",
};

// Chart tokens for the cream #fffaf1 surface: BEST red, sea teal, monsoon blue, mustard.
// Taxi yellow is too light to read on paper, so it is not a series colour here.
// Categorical slots are assigned in this fixed order, never cycled.
export const CHART = {
  single: "#c8372d", // single-series marks use BEST red
  series: ["#c8372d", "#2e8a7f", "#5b7fa6", "#b08714"],
  grid: "rgba(30,26,23,0.08)",
  axis: "#7a6d60",
  text: "#3a322c",
  muted: "#5f5449",
  surface: "#fffaf1",
  cursor: "rgba(30,26,23,0.05)",
};

// Reserved status palette: always paired with an icon/label, never used as a series colour.
// Dark enough to work as text on cream as well as fills.
export const STATUS = {
  good: "#4a7c3a",
  info: "#236d64",
  warning: "#9a7410",
  serious: "#b8582a",
  critical: "#b8322a",
  neutral: "#7a6d60",
};

export default COLORS;
