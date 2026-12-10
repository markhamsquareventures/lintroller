import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'rules/**/*.test.ts', 'helpers/eslint/**/*.test.ts'],
  },
});
