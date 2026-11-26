/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
          metallic: '#e5b858',
          bright: '#f4c430',
          dark: '#b8860b'
        },
        brand: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        },
        dark: {
          bg: '#08080a',
          surface: '#0f1015',
          card: '#14151d',
          border: 'rgba(229, 184, 88, 0.15)',
        }
      },
      fontFamily: {
        sans: ['Tektur', 'sans-serif'],
        mono: ['Tektur', 'JetBrains Mono', 'monospace'],
        display: ['Tektur', 'sans-serif'],
        accent: ['Inter', 'system-ui', 'sans-serif'],
        body: ['Tektur', 'sans-serif']
      }
    },
  },
  plugins: [],
}
