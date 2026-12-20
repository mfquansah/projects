import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    ink: { 950: "#0b0d10", 900: "#10141a", 800: "#171c24", 700: "#222a35", 600: "#313b49" },
    paper: { DEFAULT: "#f2efe8", dim: "#b9b6ad", faint: "#7d7b75" },
    home: "#f0b429", away: "#4cc2d9", signal: "#e8553d",
  }, fontFamily: { display: ["ui-serif", "Georgia", "Cambria", "serif"], sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"], mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"] } } },
  plugins: [],
} satisfies Config;
