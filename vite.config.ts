import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

const host = process.env.TAURI_DEV_HOST;

// https://vitejs.dev/config/
export default defineConfig(async () => ({
  plugins: [react(), tailwindcss()],

  // Path resolution
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },

  // Build configuration for code splitting and optimization
  build: {
    // Increase chunk size warning limit to 2000 KB
    chunkSizeWarningLimit: 2000,
    
    // Additional optimizations for smaller bundle size
    minify: 'esbuild',
    target: 'es2020',
    cssMinify: true,

    rollupOptions: {
      output: {
        // Function-based manual chunks avoid empty vendor bundles under pnpm/Vite
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (!normalizedId.includes('/node_modules/')) {
            return undefined;
          }

          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalizedId)) {
            return 'react-vendor';
          }
          if (/\/node_modules\/@radix-ui\//.test(normalizedId)) {
            return 'ui-vendor';
          }
          if (/\/node_modules\/@uiw\/react-md-editor\//.test(normalizedId)) {
            return 'editor-vendor';
          }
          if (/\/node_modules\/react-syntax-highlighter\//.test(normalizedId)) {
            return 'syntax-vendor';
          }
          if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(normalizedId)) {
            return 'motion-vendor';
          }
          if (/\/node_modules\/lucide-react\//.test(normalizedId)) {
            return 'icons-vendor';
          }
          if (/\/node_modules\/@tauri-apps\//.test(normalizedId)) {
            return 'tauri';
          }
          if (/\/node_modules\/(i18next|react-i18next|i18next-browser-languagedetector)\//.test(normalizedId)) {
            return 'i18n';
          }
          if (/\/node_modules\/(clsx|tailwind-merge|class-variance-authority)\//.test(normalizedId)) {
            return 'utils';
          }
          return undefined;
        },
      },
    },
  },
}));
