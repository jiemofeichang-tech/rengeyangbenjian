import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px"
    },
    extend: {
      fontFamily: {
        display: ['system-ui', "-apple-system", "BlinkMacSystemFont", '"PingFang SC"', '"Microsoft YaHei"', "sans-serif"],
        ui: ['system-ui', "-apple-system", "BlinkMacSystemFont", '"PingFang SC"', '"Microsoft YaHei"', "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;
