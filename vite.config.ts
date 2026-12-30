import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Относительные пути: сборка одинаково работает в корне домена и в подпапке GitHub Pages.
  base: './',
  plugins: [react()],
});
