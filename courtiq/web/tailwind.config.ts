import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    ink: { 950: "#0d1238", 900: "#121947", 800: "#1a2259", 700: "#27316b", 600: "#3b4688" },
    paper: { DEFAULT: "#f4f5ff", dim: "#c0c6ee", faint: "#98a0d4" },
    home: "#f0b429", away: "#4cc2d9", signal: "#ff8a5c", mint: "#6df2c9",
  }, fontFamily: { display: ["Outfit Variable", "ui-sans-serif", "system-ui", "sans-serif"], sans: ["Outfit Variable", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"], mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"] } } },
  plugins: [],
} satisfies Config;
