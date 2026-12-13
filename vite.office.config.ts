import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
// Separate build AND CSS: none of Univer/React belongs in the home-page dependency graph.
export default defineConfig({
  plugins: [vue()],
  base: './',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: resolve(root, 'generated/office'), emptyOutDir: true, target: 'chrome120', sourcemap: false,
    lib: { entry: resolve(root, 'src/office/main.ts'), formats: ['es'], fileName: () => 'office-ui.js', cssFileName: 'office-ui' },
    rollupOptions: { output: { chunkFileNames: 'chunks/[name]-[hash].js', manualChunks: id => id.includes('node_modules') && !id.includes('/@vue/') && !id.includes('/vue/') ? 'vendor-office' : undefined, assetFileNames: info => info.names.some(name => name.endsWith('.css')) ? 'office-ui.css' : 'assets/[name]-[hash][extname]' } }
  }
});
