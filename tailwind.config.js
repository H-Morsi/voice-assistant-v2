/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#030712',
        'bg-secondary': '#0f172a',
        'bg-tertiary': '#1e293b',
        'accent-blue': '#3b82f6',
        'accent-cyan': '#06b6d4',
        'accent-green': '#10b981',
        'accent-purple': '#8b5cf6',
        'accent-amber': '#f59e0b',
        'accent-rose': '#f43f5e',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}