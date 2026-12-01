import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#08090c",
          900: "#0b0d11",
          850: "#0f1117",
          800: "#12151c",
          750: "#161a22",
          700: "#1b202a",
          600: "#333b4b",
          500: "#525c72",
          400: "#7d8698",
          300: "#9aa2b3",
          200: "#b7bdca",
          100: "#dfe3ea",
        },
        ember: {
          50: "#fdf8ec",
          100: "#f9edcf",
          200: "#f2d99b",
          300: "#eac06a",
          400: "#e8b056",
          500: "#d9943d",
          600: "#bc722e",
          700: "#95532a",
          800: "#7a4328",
          900: "#663824",
        },
        emerald: {
          accent: "#4ec9a0",
          soft: "#2b7a63",
        },
        crimson: {
          accent: "#ef6b6b",
          soft: "#7a2f36",
        },
        arcane: {
          accent: "#9b87f5",
          soft: "#4b3f85",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        display: ["Cinzel", "Iowan Old Style", "Georgia", "serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px -12px rgba(232, 176, 86, 0.45)",
        card: "0 24px 80px -40px rgba(0, 0, 0, 0.9)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "44px 44px",
      },
      animation: {
        "fade-up": "fadeUp 0.5s ease-out both",
        "pulse-soft": "pulseSoft 3.5s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
