/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./*.html', './*.js', './services/**/*.html'],
  theme: {
    extend: {
      colors: {
        h24: {
          primary: 'var(--h24-color-primary)',
          'primary-hover': 'var(--h24-color-primary-hover)',
          secondary: 'var(--h24-color-secondary)',
          'secondary-hover': 'var(--h24-color-secondary-hover)',
          accent: 'var(--h24-color-accent)',
          background: 'var(--h24-color-bg)',
          surface: 'var(--h24-color-surface)',
          muted: 'var(--h24-color-muted)',
          border: 'var(--h24-color-border)',
          text: 'var(--h24-color-text)'
        },
        pearl: 'var(--h24-color-bg)',
        lagoon: 'var(--h24-color-secondary)',
        midnight: 'var(--h24-color-primary)',
        kariz: 'var(--h24-color-accent)'
      },
      fontFamily: { sans: ['var(--h24-font-family)'] },
      borderRadius: {
        'h24-sm': 'var(--h24-radius-sm)',
        'h24-md': 'var(--h24-radius-md)',
        'h24-lg': 'var(--h24-radius-lg)',
        'h24-xl': 'var(--h24-radius-xl)'
      },
      boxShadow: {
        'h24-sm': 'var(--h24-shadow-sm)',
        'h24-md': 'var(--h24-shadow-md)',
        'h24-lg': 'var(--h24-shadow-lg)'
      }
    }
  },
  plugins: []
};
