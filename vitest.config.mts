import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/**/*.ts'],
      exclude: ['src/lib/scriptable-utils/**', 'src/resources/**'],
      thresholds: {
        lines: 20,
        functions: 20,
        statements: 20,
        branches: 20,
      },
    },
  },
})
