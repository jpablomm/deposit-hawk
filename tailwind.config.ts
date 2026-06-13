import type { Config } from "tailwindcss";

/** Design tokens ported from the Claude Design handoff (Deposit Hawk.dc.html). */
export default {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sand: "#E7E3DA", // page background
        paper: "#FBFAF7", // card surface
        paper2: "#F6F4EF", // verdict surface
        ink: "#1B2A21", // body text
        forest: "#16331F", // deep-green panels / headings
        pine: { DEFAULT: "#2C6A4A", dark: "#235539" }, // primary
        muted: "#6E7B72",
        subtle: "#8A968C",
        faint: "#9AA49B",
        label: "#7D8A80",
        line: "#ECE8DF",
        line2: "#E5E0D4",
        // semantic chips
        cite: { bg: "#E7F0E9", ink: "#1F5B3E", line: "#CFE2D5" },
        warn: { bg: "#FBF1D8", ink: "#7A5A12", line: "#ECD79E" },
        danger: { bg: "#F7EBE5", ink: "#A8442A", line: "#EBC8B7" },
        neutralchip: { bg: "#EEF1ED", ink: "#5C685F", line: "#E0E5DD" },
        toggle: "#E6E0D5",
      },
      fontFamily: {
        sans: ["var(--font-hanken)", "system-ui", "sans-serif"],
        serif: ["var(--font-newsreader)", "Georgia", "serif"],
        mono: ["var(--font-spline-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 28px 60px -30px rgba(20,45,30,.45), 0 2px 6px rgba(20,45,30,.05)",
        btn: "0 10px 22px -12px rgba(44,106,74,.85)",
      },
    },
  },
  plugins: [],
} satisfies Config;
