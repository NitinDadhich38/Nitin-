import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#f6f1e7",
        sand: "#ece4d4",
        forest: "#0f3d2e",
        "forest-deep": "#0a2a20",
        clay: "#c97a4a",
      },
      maxWidth: { content: "1100px" },
    },
  },
  plugins: [],
};
export default config;
