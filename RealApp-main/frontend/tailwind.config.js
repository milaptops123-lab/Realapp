/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#1e3a5f",
          700: "#1e3a5f",
          800: "#152a4a",
          900: "#10213a",
        },
        secondary: {
          50: "#fdfaf3",
          100: "#f9f1dc",
          200: "#f2e0b6",
          300: "#e8ca87",
          400: "#dcaf56",
          500: "#c9a86c",
          600: "#b09058",
          700: "#8f7141",
          800: "#745b38",
          900: "#604b30",
        },
      },
    },
  },
  plugins: [],
}