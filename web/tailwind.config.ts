import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF0F6',
          100: '#FFE0EC',
          200: '#FFC2DB',
          300: '#FF8AB8',
          400: '#FF4F9A',
          500: '#E21B70',
          600: '#C2185B',
          700: '#9E124A',
          800: '#7D0F3B',
          900: '#5C0B2C',
        },
        ink: {
          950: '#0B0F17',
          900: '#111827',
          800: '#1F2937',
          700: '#374151',
          600: '#4B5563',
          500: '#6B7280',
          400: '#9CA3AF',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(17, 24, 39, 0.06)',
        card: '0 8px 30px -8px rgba(17, 24, 39, 0.09)',
        pink: '0 10px 28px -6px rgba(226, 27, 112, 0.35)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.4s ease-out both',
        'slide-in': 'slideInRight 0.28s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pop-in': 'popIn 0.2s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
