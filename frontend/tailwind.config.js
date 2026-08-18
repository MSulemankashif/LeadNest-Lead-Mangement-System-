/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1B2A2F",       // deep slate-navy — primary text, dark surfaces
        clay: "#C9622A",      // burnt terracotta — primary accent / CTAs
        sand: "#F2EFE9",      // warm off-white — app background
        parchment: "#F7F5EF", // card background
        gold: "#EFE2C0",      // muted gold — highlights on dark surfaces
        moss: "#4B6157",      // secondary accent — success / "won" states
        brick: "#A13D2B",     // danger / "lost" states
        stone: "#8A8478",     // muted text
        line: "#E4DFD3",      // hairline borders
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Inter'", "sans-serif"],
      },
      boxShadow: {
        soft: "0 2px 12px rgba(27, 42, 47, 0.06)",
        card: "0 1px 3px rgba(27, 42, 47, 0.08), 0 1px 2px rgba(27,42,47,0.04)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
