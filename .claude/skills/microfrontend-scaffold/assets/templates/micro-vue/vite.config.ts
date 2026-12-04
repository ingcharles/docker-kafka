import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Se publica como un único bundle ES: dist/mfe-__NAME__.js (+ .css)
export default defineConfig(({ command }) => ({
  plugins: [vue()],
  define: command === 'build' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {},
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/element.ts',
      formats: ['es'],
      fileName: () => 'mfe-__NAME__.js',
      cssFileName: 'mfe-__NAME__',
    },
  },
}));
