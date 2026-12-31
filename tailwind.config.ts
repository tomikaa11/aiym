import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#f3f2ee",
          900: "#fafaf8",
          800: "#ffffff",
          700: "#eceae4",
          600: "#ddd9d0",
        },
        mist: {
          100: "#171717",
          300: "#3f3f3f",
          500: "#525252",
        },
        aqua: {
          300: "#3d5c56",
          400: "#2c4a44",
          500: "#243d39",
        },
        pulse: "#9b3a32",
        sleep: "#4a5878",
        load: "#8a6a24",
        ready: "#3d5c48",
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "system-ui", "sans-serif"],
        mono: ["var(--font-ibm)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 10px 30px -18px rgba(23, 23, 23, 0.18)",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
