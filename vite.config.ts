import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), {
    name: 'pages',
    enforce: 'post',
    generateBundle(_, bundle) {
      this.emitFile({type:'asset',fileName:'.nojekyll',source:'\n'});
      // A standalone URL keeps the intended tab when a shared link loses its fragment.
      const page = bundle['index.html'];
      if (page?.type !== 'asset' || typeof page.source !== 'string') {
        this.error('Missing built index.html');
        return;
      }
      this.emitFile({
        type:'asset',
        fileName:'net.html',
        source:page.source.replace(/<title>.*?<\/title>/,
          '<title>Appendiceal NET histology · Reem Aljohani</title>')
      });
    }
  }],
  build: {
    outDir: 'docs',
    assetsDir: '',
    rollupOptions: {
      output: {
        entryFileNames:'app-[hash].js',
        chunkFileNames:'[name]-[hash].js',
        assetFileNames:asset => asset.names.some(name=>name.endsWith('.glb'))
          ? '[name][extname]' : '[name]-[hash][extname]'
      }
    }
  }
});
