import { defineConfig } from 'vitest/config'

/**
 * The functions have their own tests.
 *
 * They are CommonJS and they run on Node, so they are tested separately from
 * the app. What is tested here is the reading of the model's answers, which
 * is where a bad number becomes a number somebody orders from.
 */
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    reporters: ['default'],
  },
})
