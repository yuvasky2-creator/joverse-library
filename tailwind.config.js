/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#060b18",
        panel: "#0e1730",
        raised: "#16213f",
        line: "rgb(var(--line) / var(--line-a))",
        text: "rgb(var(--text) / <alpha-value>)",
        mid: "rgb(var(--mid) / <alpha-value>)",
        blue: "#2b5cff",
        sky: "rgb(var(--sky) / <alpha-value>)",
        silver: "#dfe5f0",
        amber: "#ffb35c",
        red: "#ff8f8f",
        green: "#6fe0ae",
      },
      fontFamily: { sans: ["Archivo", "system-ui", "sans-serif"] },
      borderRadius: { DEFAULT: "4px", lg: "8px" },
    },
  },
  plugins: [],
};
