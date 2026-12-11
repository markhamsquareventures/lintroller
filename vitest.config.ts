import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.ts', 'rules/**/*.test.ts', 'helpers/eslint/**/*.test.ts'],
  },
});
