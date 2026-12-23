import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// عنوان السيرفر في التطوير. كل طلبات /api و /uploads و /config.js بتتحوّل له،
// فمفيش CORS ولا بورت مكتوب في كود الفرونت.
const API_TARGET = process.env.API_TARGET || 'http://localhost:5000';

const pages = Object.fromEntries(
  readdirSync(resolve('HTML'))
    .filter((file) => file.endsWith('.html'))
    .map((file) => [`HTML/${file.replace(/\.html$/, '')}`, resolve('HTML', file)])
);

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/uploads': { target: API_TARGET, changeOrigin: true },
      '/config.js': { target: API_TARGET, changeOrigin: true },
    },
  },
  preview: {
    port: 4173,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        ...pages
      }
    }
  }
});
