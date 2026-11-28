/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0E0E0F",
        card: "#1A1A1C",
        card2: "#232326",
        line: "#2A2A2E",
        muted: "#9CA3AF",
        accent: "#8B5CF6",
        accent2: "#7C3AED"
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] }
    }
  },
  plugins: []
}
