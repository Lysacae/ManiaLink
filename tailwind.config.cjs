/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#1E1F22',
          soft: '#16171A',
          mute: '#26282D',
          line: '#3A3D44'
        },
        mist: {
          DEFAULT: '#A0A4AD',
          bright: '#E6E7EA'
        },
        accent: {
          DEFAULT: '#4C8DFF',
          dim: '#3A74D6',
          glow: 'rgba(76, 141, 255, 0.16)'
        },
        danger: '#FF5C7A',
        warn: '#FFB020'
      },
      fontFamily: {
        sans: ['Outfit', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace']
      },
      boxShadow: {
        glow: 'none'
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
