/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      spacing: {
        'section-gap': '36px',
        'page-gap': '40px',
      },
      fontFamily: {
        code: ["'IM Fell English'", 'Georgia', 'serif'],
      cinzel: ["'Cinzel'", 'serif'],
      },
      scale: {
        press: '0.98',
      },
      keyframes: {
        psyPulse: {
          '0%, 100%': { boxShadow: 'var(--glow-lo)' },
          '50%': { boxShadow: 'var(--glow-hi)' },
        },
        marchingDashes: {
          to: { strokeDashoffset: -22 },
        },
        dimIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'psy-pulse': 'psyPulse 2.4s ease-in-out infinite',
        'marching-dashes': 'marchingDashes 0.6s linear infinite',
        'dim-in': 'dimIn 300ms ease-out',
      },
    },
  },
  plugins: [],
};
