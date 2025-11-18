import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f1f9ff",
          100: "#dbeeff",
          200: "#b8ddff",
          300: "#82c4ff",
          400: "#4aa5ff",
          500: "#1a82ff",
          600: "#0062e6",
          700: "#004ec0",
          800: "#004299",
          900: "#00346b"
        },
        success: {
          50: "#e8f9f0",
          100: "#c9efd9",
          200: "#95dfb6",
          300: "#5acb8a",
          400: "#35b56c",
          500: "#179b51",
          600: "#0d7b3f",
          700: "#0d6133",
          800: "#0b4c2a",
          900: "#08361c"
        },
        danger: "#dc2626"
      }
    },
    fontFamily: {
      sans: ["'Open Sans'", "system-ui", "sans-serif"],
      heading: ["'Roboto'", "system-ui", "sans-serif"]
    }
  },
  plugins: []
};

export default config;
