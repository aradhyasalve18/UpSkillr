/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Neutral surfaces — a cool, slightly blue-tinted grey so the brand colour feels native.
        canvas: "#F5F7FB",
        surface: "#FFFFFF",
        ink: { DEFAULT: "#0F172A", soft: "#475569", faint: "#64748B" },
        line: { DEFAULT: "#E2E8F0", strong: "#CBD5E1" },
        border: { subtle: "#E2E8F0" },
        // Primary: trustworthy "learning blue" (60-30-10 rule → neutrals / brand / accent)
        brand: {
          50: "#EFF4FF", 100: "#DCE7FF", 200: "#BFD1FF", 300: "#93B0FF", 400: "#6088F7",
          500: "#3B67EA", 600: "#2850D6", 700: "#213FAD", 800: "#1E3687", 900: "#1B2D6B",
        },
        // Accent: warm amber – ratings, highlights, "needs attention"
        accent: { 50: "#FFF8E7", 100: "#FFEDBF", 400: "#FBBF24", 500: "#F59E0B", 600: "#D97706", 700: "#B45309" },
        // Semantic: growth / completion
        success: { DEFAULT: "#047857", 50: "#ECFDF5", 100: "#D1FAE5", 500: "#10B981", 600: "#059669", 700: "#047857" },
        warning: { DEFAULT: "#B45309", 50: "#FFFBEB", 100: "#FEF3C7" },
        error: { DEFAULT: "#B91C1C", 50: "#FEF2F2", 100: "#FEE2E2" },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ['"Plus Jakarta Sans"', "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.05)",
        raised: "0 12px 32px -14px rgba(15,23,42,0.22), 0 4px 10px -4px rgba(15,23,42,0.08)",
      },
      keyframes: {
        "fade-up": { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "none" } },
      },
      animation: { "fade-up": "fade-up .35s ease-out both" },
    },
  },
  plugins: [],
};
