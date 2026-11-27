import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local development: the browser calls /api and Vite forwards it to the backend on your computer.
// (On Railway the nginx in the frontend container does the same job: see frontend/nginx.conf.template.)
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:5000' } },
});
