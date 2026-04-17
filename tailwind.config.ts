import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      colors: {
        ink: {
          950: "#0b0f17",
          900: "#0f1521",
          800: "#161d2b",
          700: "#1f2838",
          600: "#2a3447",
          500: "#3b4860",
          400: "#5d6b85",
          300: "#8693ad",
          200: "#b8c2d4",
          100: "#e4e8f0",
        },
        accent: {
          DEFAULT: "#dc382c",
          hover: "#e8584c",
          soft: "#3a1a18",
        },
      },
    },
  },
  plugins: [],
};

export default config;
