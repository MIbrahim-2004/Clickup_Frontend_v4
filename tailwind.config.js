/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/layouts/*.html',
    './src/partials/*.html',
    './src/templates/*.js',
    './src/js/*.js',
    './src/data/**/*.js',
    './src/pages/*.html',
    '!./src/pages/templates-ssr/**/*.html',
    '!./src/pages/artifacts-ssr/**/*.html',
    '!./src/pages/blog-ssr/**/*.html',
    '!./src/pages/sitewide-ssr/**/*.html',
    './scripts/**/*.js',
    './tailwind.config.js'
  ],
  theme: {
    extend: {
      fontFamily: {
        frances: ['Fraunces', 'serif'],
        urbanist: ['Urbanist', 'sans-serif'],
        hand: ['Handlee', 'cursive']
      },
      screens: {
        xs: '900px'
      }
    }
  },
  plugins: []
};
