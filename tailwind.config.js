/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#09090b",
        panel: "#141416",
        raised: "#1f1f23",
        line: "rgb(var(--line) / var(--line-a))",
        text: "rgb(var(--text) / <alpha-value>)",
        mid: "rgb(var(--mid) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        sky: "rgb(var(--sky) / <alpha-value>)",
        amber: "#ffb35c",
        red: "#ff8f8f",
        green: "#6fe0ae",
      },
      fontFamily: { sans: ["Archivo", "system-ui", "sans-serif"] },
      borderRadius: { DEFAULT: "10px", lg: "18px" },
    },
  },
  plugins: [],
};
