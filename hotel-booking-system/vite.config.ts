import {defineConfig} from 'vite';
import tailwindcss from '@tailwindcss/vite';

const apiProxy = { '/api': 'http://127.0.0.1:8080' };

export default defineConfig({
  plugins: [tailwindcss()],
  server: { proxy: apiProxy, forwardConsole: false },
  preview: { proxy: apiProxy },
});
