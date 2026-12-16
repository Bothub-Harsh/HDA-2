/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      colors: {
        canvas: '#F7F6F2',
        surface: '#FFFFFF',
        ink: '#111315',
        muted: '#5F6368',
        accent: {
          DEFAULT: '#C85A32',
          hover: '#A94825',
          soft: '#F6EAE5',
        },
        line: '#E6E4DF',
      },
    },
  },
  plugins: [],
};
