import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite + Vitest (las pruebas usan jsdom para simular el DOM)
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
    coverage: { provider: 'v8', include: ['src/**/*.{js,jsx}'], exclude: ['src/test/**', 'src/main.jsx'] },
  },
});
