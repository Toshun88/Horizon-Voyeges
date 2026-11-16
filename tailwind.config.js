/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./services/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: "#0B2545",
          "navy-light": "#134074",
          "navy-dark": "#051622",
          orange: "#F5A623",
          "orange-hover": "#E09214",
          teal: "#14B8A6",
          "teal-dark": "#0F766E",
          "teal-light": "#CCFBF1",
          bg: "#F5F7FA",
          card: "#FFFFFF",
          muted: "#64748B",
          border: "#E2E8F0",
        },
        bkash: "#D12053",
        nagad: "#E84D0E",
        rocket: "#8C3494",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Poppins", "ui-sans-serif", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        bengali: ["var(--font-hind-siliguri)", "'Hind Siliguri'", "'Noto Sans Bengali'", "sans-serif"],
      },
      boxShadow: {
        card: "0 4px 20px -2px rgba(11, 37, 69, 0.07), 0 2px 6px -1px rgba(11, 37, 69, 0.04)",
        "card-hover": "0 10px 30px -3px rgba(11, 37, 69, 0.12), 0 4px 10px -2px rgba(11, 37, 69, 0.06)",
        float: "0 20px 40px -10px rgba(11, 37, 69, 0.2)",
      },
      borderRadius: {
        card: "14px",
      },
    },
  },
  plugins: [],
};
