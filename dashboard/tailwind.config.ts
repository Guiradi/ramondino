import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brasil: {
          verde: "#009C3B",
          "verde-escuro": "#005A20",
          amarelo: "#FFDF00",
          "amarelo-quente": "#FFC400",
          azul: "#002776",
          creme: "#FFF8E7",
        },
      },
      fontFamily: {
        display: ["var(--font-bebas)", "Impact", "sans-serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        gym: "0 10px 30px -10px rgba(0, 156, 59, 0.35)",
        podio: "0 20px 40px -12px rgba(255, 196, 0, 0.45)",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(255, 223, 0, 0.6)" },
          "50%": { boxShadow: "0 0 0 14px rgba(255, 223, 0, 0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 2.2s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
