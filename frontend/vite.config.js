import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  
  server: {
    port: 5173,
    // Proxy API requests to backend during development
    proxy: {
      '/api': {
        target: 'http://localhost:5002',
        changeOrigin: true,
        secure: false
      }
    }
  },

  build: {
    outDir: 'dist',
    sourcemap: false,
    // Optimize bundle size
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true
      }
    },
    // Chunk splitting for better caching
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'axios-vendor': ['axios']
        }
      }
    }
  },

  // Resolve aliases for cleaner imports
  resolve: {
    alias: {
      '@': '/src'
    }
  }
});


// import { defineConfig } from 'vite'
// import react from '@vitejs/plugin-react'
// import terser from 'terser'

// export default defineConfig({
//   plugins: [react()],
//   build: {
//     minify: 'terser', // explicitly use terser
//   },
// })
