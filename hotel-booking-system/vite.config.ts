import {defineConfig} from 'vite';

const apiProxy = { '/api': 'http://127.0.0.1:8080' };

export default defineConfig({
  server: { proxy: apiProxy, forwardConsole: false },
  preview: { proxy: apiProxy },
});
