/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./*.html', './*.js', './services/**/*.html'],
  theme: { extend: { colors: { pearl: '#f7fafc', lagoon: '#13a89e', midnight: '#102b35', kariz: '#d8b36b' }, fontFamily: { sans: ['Estedad', 'Tahoma', 'sans-serif'] } } },
  plugins: []
};