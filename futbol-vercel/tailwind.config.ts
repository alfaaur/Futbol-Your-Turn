import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)', surface: 'var(--surface)', ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)',
        pitch: 'var(--pitch)', onpitch: 'var(--on-pitch)', atk: 'var(--atk)', def: 'var(--def)', loss: 'var(--loss)', tint: 'var(--tint)'
      },
      fontFamily: {
        display: ['var(--font-display)', 'Arial Narrow', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'Segoe UI', 'sans-serif']
      }
    }
  },
  plugins: []
};
export default config;
