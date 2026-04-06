import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1f2937",
        mist: "#f6f1e8",
        ember: "#d97706",
        lagoon: "#0f766e",
        pine: "#1d4d4f",
        paper: "#fffdf8",
      },
      boxShadow: {
        panel: "0 20px 40px rgba(31, 41, 55, 0.12)",
      },
      fontFamily: {
        sans: ["'Hiragino Sans'", "'Yu Gothic'", "'IBM Plex Sans JP'", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

