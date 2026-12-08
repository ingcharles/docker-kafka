import { defineConfig } from 'vitest/config';

// Cobertura mínima exigida (la misma regla que dominio y aplicación de cada app).
const COBERTURA_MINIMA = 80;

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/fachada-listado-paginado/fachada-listado-paginado.ts'],
      exclude: ['src/**/*.spec.ts'],
      thresholds: {
        statements: COBERTURA_MINIMA,
        branches: COBERTURA_MINIMA,
        functions: COBERTURA_MINIMA,
        lines: COBERTURA_MINIMA,
      },
    },
  },
});
