import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // iOS dark (system colors)
        ios: {
          bg: "#000000", card: "#1c1c1e", fill: "#2c2c2e", sep: "#38383a",
          label2: "#8e8e93", label3: "#636366",
          blue: "#0a84ff", green: "#30d158", red: "#ff453a", orange: "#ff9f0a",
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"SF Pro Display"', '"Helvetica Neue"', "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
