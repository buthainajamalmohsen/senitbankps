import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
  	container: {
  		center: true,
  		padding: '2rem',
  		screens: {
  			'2xl': '1400px'
  		}
  	},
  	extend: {
		colors: {
			border: 'hsl(var(--border))',
			input: 'hsl(var(--input))',
			ring: 'hsl(var(--ring))',
			background: 'hsl(var(--background))',
			foreground: 'hsl(var(--foreground))',
			primary: {
				DEFAULT: 'hsl(var(--primary))',
				foreground: 'hsl(var(--primary-foreground))'
			},
			secondary: {
				DEFAULT: 'hsl(var(--secondary))',
				foreground: 'hsl(var(--secondary-foreground))'
			},
			destructive: {
				DEFAULT: 'hsl(var(--destructive))',
				foreground: 'hsl(var(--destructive-foreground))'
			},
			muted: {
				DEFAULT: 'hsl(var(--muted))',
				foreground: 'hsl(var(--muted-foreground))'
			},
			accent: {
				DEFAULT: 'hsl(var(--accent))',
				foreground: 'hsl(var(--accent-foreground))'
			},
			popover: {
				DEFAULT: 'hsl(var(--popover))',
				foreground: 'hsl(var(--popover-foreground))'
			},
			card: {
				DEFAULT: 'hsl(var(--card))',
				foreground: 'hsl(var(--card-foreground))'
			},
			sidebar: {
				DEFAULT: 'hsl(var(--sidebar-background))',
				foreground: 'hsl(var(--sidebar-foreground))',
				primary: 'hsl(var(--sidebar-primary))',
				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
				accent: 'hsl(var(--sidebar-accent))',
				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
				border: 'hsl(var(--sidebar-border))',
				ring: 'hsl(var(--sidebar-ring))'
			},
			positive: {
				DEFAULT: 'hsl(var(--positive))',
				foreground: 'hsl(var(--positive-foreground))'
			},
			neutral: {
				DEFAULT: 'hsl(var(--neutral))',
				foreground: 'hsl(var(--neutral-foreground))'
			},
			negative: {
				DEFAULT: 'hsl(var(--negative))',
				foreground: 'hsl(var(--negative-foreground))'
			},
			chart: {
				'1': 'hsl(var(--chart-1))',
				'2': 'hsl(var(--chart-2))',
				'3': 'hsl(var(--chart-3))',
				'4': 'hsl(var(--chart-4))',
				'5': 'hsl(var(--chart-5))'
			}
		},
		borderRadius: {
			lg: 'var(--radius)',
			md: 'calc(var(--radius) - 2px)',
			sm: 'calc(var(--radius) - 4px)'
		},
		keyframes: {
			'accordion-down': {
				from: { height: '0' },
				to: { height: 'var(--radix-accordion-content-height)' }
			},
			'accordion-up': {
				from: { height: 'var(--radix-accordion-content-height)' },
				to: { height: '0' }
			},
			'fade-in': {
				from: { opacity: '0', transform: 'translateY(10px)' },
				to: { opacity: '1', transform: 'translateY(0)' }
			},
			'slide-up': {
				from: { opacity: '0', transform: 'translateY(24px)' },
				to: { opacity: '1', transform: 'translateY(0)' }
			},
			'slide-in-right': {
				from: { opacity: '0', transform: 'translateX(20px)' },
				to: { opacity: '1', transform: 'translateX(0)' }
			},
			'scale-up': {
				from: { opacity: '0', transform: 'scale(0.85)' },
				to: { opacity: '1', transform: 'scale(1)' }
			},
			'reveal': {
				from: { opacity: '0', transform: 'translateY(16px) scale(0.97)' },
				to: { opacity: '1', transform: 'translateY(0) scale(1)' }
			},
			'pop': {
				from: { opacity: '0', transform: 'scale(0.7)' },
				to: { opacity: '1', transform: 'scale(1)' }
			},
			'counter-pop': {
				'0%': { opacity: '0', transform: 'scale(0.7) translateY(10px)' },
				'70%': { transform: 'scale(1.05) translateY(-2px)' },
				'100%': { opacity: '1', transform: 'scale(1) translateY(0)' }
			},
			'gradient-shift': {
				'0%': { backgroundPosition: '0% 50%' },
				'50%': { backgroundPosition: '100% 50%' },
				'100%': { backgroundPosition: '0% 50%' }
			},
			'glow-pulse': {
				'0%': { boxShadow: '0 0 8px hsl(var(--primary) / 0.3)' },
				'100%': { boxShadow: '0 0 28px hsl(var(--primary) / 0.7)' }
			},
			'border-glow': {
				'0%, 100%': { borderColor: 'hsl(var(--primary) / 0.3)' },
				'50%': { borderColor: 'hsl(var(--secondary) / 0.5)' }
			},
			'float': {
				'0%, 100%': { transform: 'translateY(0px)' },
				'50%': { transform: 'translateY(-12px)' }
			},
			'bounce-soft': {
				'0%, 100%': { transform: 'translateY(0px)' },
				'50%': { transform: 'translateY(-6px)' }
			},
			'pulse-ring': {
				'0%': { transform: 'scale(1)', opacity: '0.8' },
				'100%': { transform: 'scale(1.4)', opacity: '0' }
			},
			'pulse-subtle': {
				'0%, 100%': { opacity: '1' },
				'50%': { opacity: '0.7' }
			},
			'rotate-slow': {
				from: { transform: 'rotate(0deg)' },
				to: { transform: 'rotate(360deg)' }
			},
			'skeleton-shimmer': {
				'0%': { backgroundPosition: '-200% 0' },
				'100%': { backgroundPosition: '200% 0' }
			}
		},
		animation: {
			'accordion-down':    'accordion-down 0.2s ease-out',
			'accordion-up':      'accordion-up 0.2s ease-out',
			'fade-in':           'fade-in 0.5s ease-out',
			'slide-up':          'slide-up 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
			'slide-in-right':    'slide-in-right 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
			'scale-up':          'scale-up 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
			'reveal':            'reveal 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
			'pop':               'pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
			'counter-pop':       'counter-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
			'gradient-shift':    'gradient-shift 8s ease infinite',
			'glow-pulse':        'glow-pulse 2.5s ease-in-out infinite alternate',
			'border-glow':       'border-glow 3s ease-in-out infinite',
			'float':             'float 4s ease-in-out infinite',
			'bounce-soft':       'bounce-soft 2.5s ease-in-out infinite',
			'pulse-ring':        'pulse-ring 2s ease-out infinite',
			'pulse-subtle':      'pulse-subtle 2s ease-in-out infinite',
			'rotate-slow':       'rotate-slow 10s linear infinite',
			'skeleton-shimmer':  'skeleton-shimmer 1.5s ease-in-out infinite',
		},
		fontFamily: {
			sans: [
				'Tajawal',
				'Readex Pro',
				'ui-sans-serif',
				'system-ui',
				'-apple-system',
				'sans-serif'
			],
			mono: [
				'ui-monospace',
				'SFMono-Regular',
				'Menlo',
				'Monaco',
				'monospace'
			]
		},
		boxShadow: {
			'card': 'var(--shadow-card)',
			'card-hover': 'var(--shadow-card-hover)',
			'elevated': 'var(--shadow-elevated)'
		}
	}
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
