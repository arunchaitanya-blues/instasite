
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [react()],
  // Expose env vars starting with these prefixes to the client
  envPrefix: ['SUPABASE_', 'GEMINI_', 'API_', 'VITE_', 'NEXT_PUBLIC_'],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
