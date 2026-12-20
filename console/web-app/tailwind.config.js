const color = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** Every value points at a CSS variable in src/theme.css. @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class", // set from the app's own switch in StyleHandler
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      background: color("background"),
      surface: { DEFAULT: color("surface"), muted: color("surface-muted") },
      foreground: {
        DEFAULT: color("foreground"),
        muted: color("foreground-muted"),
      },
      border: { DEFAULT: color("border"), control: color("border-control") },
      primary: {
        DEFAULT: color("primary"),
        hover: color("primary-hover"),
        foreground: color("primary-foreground"),
        soft: color("primary-soft"),
      },
      danger: {
        DEFAULT: color("danger"),
        hover: color("danger-hover"),
        foreground: color("danger-foreground"),
        soft: color("danger-soft"),
      },
      success: { DEFAULT: color("success"), soft: color("success-soft") },
      warning: { DEFAULT: color("warning"), soft: color("warning-soft") },
      brand: { green: color("brand-green"), yellow: color("brand-yellow") },
      overlay: "var(--overlay)",
    },
    fontSize: {
      xs: ["var(--text-xs)", "1.5"],
      sm: ["var(--text-sm)", "1.5"],
      base: ["var(--text-base)", "1.5"],
      lg: ["var(--text-lg)", "1.4"],
      xl: ["var(--text-xl)", "1.3"],
    },
    borderRadius: {
      none: "0",
      sm: "var(--radius-sm)",
      DEFAULT: "var(--radius-md)",
      md: "var(--radius-md)",
      lg: "var(--radius-lg)",
      full: "9999px",
    },
    boxShadow: {
      none: "none",
      sm: "var(--shadow-sm)",
      md: "var(--shadow-md)",
      lg: "var(--shadow-lg)",
    },
    extend: {
      borderColor: { DEFAULT: color("border") },
      textColor: { primary: { DEFAULT: color("primary-text") } },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        heading: ['"Exo 2"', "Inter", "sans-serif"],
      },
      spacing: {
        page: "var(--space-page)",
        card: "var(--space-card)",
        control: "var(--control-height)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" } },
        "dialog-in": {
          from: { opacity: "0", transform: "translateY(8px) scale(0.98)" },
        },
        node: { "0%, 60%, 100%": { opacity: "1" }, "30%": { opacity: "0.2" } },
        // Needs pathLength 100 and the dash of CircuitBackground
        "trace-flow": {
          "0%": { strokeDashoffset: "8" },
          "60%, 100%": { strokeDashoffset: "-101" },
        },
        "node-ring": {
          "0%": { transform: "scale(1)", opacity: "1" },
          "25%, 100%": { transform: "scale(2.6)", opacity: "0" },
        },
      },
      animation: {
        "fade-in": "fade-in 150ms ease-out",
        "dialog-in": "dialog-in 180ms ease-out",
        node: "node 1.6s ease-in-out infinite",
        "trace-flow": "trace-flow 9s linear infinite",
        "node-ring": "node-ring 6s ease-out infinite",
      },
    },
  },
};
