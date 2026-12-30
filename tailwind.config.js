/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#09090b",
        surface: "#141417",
        raised: "#1a1a1f",
        line: "rgba(255,255,255,0.1)",
        text: "#f4f4f5",
        mid: "#a1a1aa",
        green: "#4ade80",
        red: "#f87171",
      },
      fontFamily: {
        sans: ['"Manrope Variable"', "system-ui", "sans-serif"],
        display: ['"Sora Variable"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
