import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Se publica como un único bundle ES: dist/mfe-__NAME__.js (+ .css)
export default defineConfig(({ command }) => ({
  plugins: [react()],
  define: command === 'build' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {},
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/element.tsx',
      formats: ['es'],
      fileName: () => 'mfe-__NAME__.js',
      cssFileName: 'mfe-__NAME__',
    },
  },
}));
