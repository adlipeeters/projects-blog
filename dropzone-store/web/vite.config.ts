import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development the API runs on :3001 and Vite proxies /api to it, which mirrors CloudFront
// routing /api/* to the ALB in AWS: one origin, no CORS.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3001' } },
});
