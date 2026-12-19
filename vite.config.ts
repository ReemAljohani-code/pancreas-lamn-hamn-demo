import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), {
    name: 'pages',
    generateBundle() { this.emitFile({type:'asset',fileName:'.nojekyll',source:'\n'}); }
  }],
  build: {
    outDir: 'docs',
    assetsDir: '',
    rollupOptions: {output: {assetFileNames:'[name][extname]',chunkFileNames:'[name].js',entryFileNames:'app.js'}}
  }
});
