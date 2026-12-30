import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#07090c",
          900: "#0c1016",
          800: "#121821",
          700: "#18212c",
          600: "#243140",
        },
        mist: {
          100: "#e8eef5",
          300: "#b7c4d4",
          500: "#8b9cb0",
        },
        aqua: {
          300: "#7af0d4",
          400: "#3ee0c4",
          500: "#1fbfa4",
        },
        pulse: "#ff5d7a",
        sleep: "#8b7cff",
        load: "#f0b429",
        ready: "#b6e35b",
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "system-ui", "sans-serif"],
        mono: ["var(--font-ibm)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px -12px rgba(62, 224, 196, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
