/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FFFBF2',
        ink: '#1F2937',
        coin: '#F59E0B',
        emeraldSuccess: '#10B981',
        coralRetry: '#F97316',
      },
      keyframes: {
        wobble: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-6px)' },
          '50%': { transform: 'translateX(6px)' },
          '75%': { transform: 'translateX(-4px)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        breathe: {
          '0%, 100%': { transform: 'scaleY(1)' },
          '50%': { transform: 'scaleY(1.03)' },
        },
        gentleHop: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        wobble: 'wobble 200ms ease-in-out',
        floatSlow: 'floatSlow 3.5s ease-in-out infinite',
        breathe: 'breathe 3s ease-in-out infinite',
        gentleHop: 'gentleHop 0.7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
