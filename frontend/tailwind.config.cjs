module.exports = {
      content: ['./index.html', './src/**/*.{ts,tsx}'],
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Instrument Sans', 'sans-serif'],
            serif: ['Source Serif 4', 'serif'],
            mono: ['IBM Plex Mono', 'monospace'],
          },
          borderRadius: {
            sm: '4px',
            md: '6px',
            lg: '8px',
            xl: '10px',
            '2xl': '12px',
            '3xl': '14px',
          },
          boxShadow: {
            /* OpenAI-style subtle shadows */
            xs: '0 1px 2px rgba(15, 23, 42, 0.05)',
            sm: '0 2px 6px rgba(15, 23, 42, 0.08)',
            md: '0 8px 18px rgba(15, 23, 42, 0.12)',
            lg: '0 16px 32px rgba(15, 23, 42, 0.14)',
            soft: '0 4px 12px rgba(15, 23, 42, 0.08)',
            glow: '0 0 18px rgba(16, 163, 127, 0.25)',
          },
          colors: {
            /* Semantic Colors (Themed) */
            app: 'var(--bg-app)',
            canvas: 'var(--bg-canvas)',
            panel: 'var(--bg-panel)',
            'panel-hover': 'var(--bg-panel-hover)',
            text: {
              main: 'var(--text-main)',
              muted: 'var(--text-muted)',
              inverted: 'var(--text-inverted)',
            },
            border: {
              base: 'var(--border-base)',
              hover: 'var(--border-hover)',
              hairline: 'var(--border-hairline)',
            },
            primary: {
              DEFAULT: 'var(--accent-primary)',
              hover: 'var(--accent-primary-hover)',
              subtle: 'var(--accent-primary-subtle)',
              glow: 'var(--accent-glow)',
            },
            emerald: {
              50: '#ECFDF7',
              100: '#D1FAED',
              200: '#A7F3D6',
              300: '#6EE7B7',
              400: '#34D399',
              500: '#10A37F',
              600: '#0E8E6E',
              700: '#0B6A54',
              800: '#094F3F',
              900: '#063528',
            },
            amber: {
              50: '#FFF7ED',
              100: '#FFE9D5',
              200: '#FFD0A8',
              300: '#F8B07A',
              400: '#EB8E56',
              500: '#D16A3A',
              600: '#B9572F',
              700: '#8F4323',
              800: '#6B311B',
              900: '#4A1F12',
            },
            /* OpenAI light neutrals */
            sage: {
              50: '#F2FBF8',
              100: '#E3F6EF',
              200: '#C7ECE0',
              300: '#A6DDCD',
              400: '#77C7B0',
              500: '#4EAF95',
              600: '#369A82',
              700: '#2C7D69',
              800: '#236155',
              900: '#1A453E',
            },
            earth: {
              cream: '#F7F7F8',
              linen: '#EFF1F4',
              stone: '#D9DDE3',
            },
            ink: {
              900: '#0F172A',
              800: '#1F2937',
              700: '#334155',
            }
          },
        },
      },
    };
