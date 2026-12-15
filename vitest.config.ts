import { defineConfig } from 'vitest/config';

// Testes do scaffold ficam restritos às ferramentas; app/ tem repositório e testes próprios.
export default defineConfig({
  test: {
    include: ['tools/**/*.test.ts'],
    exclude: ['**/node_modules/**', 'app/**'],
  },
});
