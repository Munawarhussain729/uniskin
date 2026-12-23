/** @type {import("tailwindcss").Config} */
export default {
  darkMode: ["class"],
  content: ["./**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "hsl(var(--brand) / <alpha-value>)",
          fg: "hsl(var(--brand-fg) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "hsl(var(--danger) / <alpha-value>)",
          fg: "hsl(var(--danger-fg) / <alpha-value>)",
        },
        edge: "hsl(var(--edge) / <alpha-value>)",
        ink: "hsl(var(--ink) / <alpha-value>)",
        paper: "hsl(var(--paper) / <alpha-value>)",
        field: {
          DEFAULT: "hsl(var(--field) / <alpha-value>)",
          100: "hsl(var(--field-100) / <alpha-value>)",
        },
      },
    },
  },
  plugins: [],
};
