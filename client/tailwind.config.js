/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#060B1A",
          900: "#0B132B",
          800: "#1C2541",
          700: "#27345A",
        },
        violetBrand: {
          600: "#6D28D9",
          500: "#7C3AED",
          400: "#8B5CF6",
          100: "#EDE9FE",
        },
      },
    },
  },
  plugins: [],
};
