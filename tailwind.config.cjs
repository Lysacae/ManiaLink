/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0B0F14',
          soft: '#10161E',
          mute: '#141A22',
          line: '#1E2733'
        },
        mist: {
          DEFAULT: '#8B9BB0',
          bright: '#C5D0DE'
        },
        accent: {
          DEFAULT: '#00E5A8',
          dim: '#00B884',
          glow: 'rgba(0, 229, 168, 0.18)'
        },
        danger: '#FF5C7A',
        warn: '#FFB020'
      },
      fontFamily: {
        sans: ['Outfit', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace']
      },
      boxShadow: {
        glow: '0 0 40px rgba(0, 229, 168, 0.12)'
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' }
        },
        progressShine: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '100% 50%' }
        }
      },
      animation: {
        fadeUp: 'fadeUp 0.35s ease-out',
        pulseSoft: 'pulseSoft 1.8s ease-in-out infinite',
        progressShine: 'progressShine 1.4s linear infinite'
      }
    }
  },
  plugins: []
}
