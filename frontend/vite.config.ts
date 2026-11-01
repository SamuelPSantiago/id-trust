import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Porta fixa porque WEBAUTHN_ORIGIN é http://localhost:5173. Sem changeOrigin, o backend vê o
// Host do front e o cookie de sessão fica na mesma origem da página.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '^/api(/|\\?|$)': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:8000',
      },
    },
  },
});
