// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  
  // Fix production builds for Tauri
  clearScreen: false,
  
  server: {
    port: 5173,
    strictPort: true,
  },
  
  envPrefix: ['VITE_', 'TAURI_'],
  
  build: {
    target: process.env.TAURI_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
    sourcemap: !!process.env.TAURI_DEBUG,
    
    rollupOptions: {
      output: {
        // Don't split chunks in Tauri - keeps everything together
        manualChunks: undefined,
      }
    },
    
    chunkSizeWarningLimit: 2000,
  },
  
  resolve: {
    alias: {
      '@': '/src'
    }
  }
});
