// Timing tests run in their own pass, one file at a time, so no other test file shares the CPU while they
// measure (the plan's budget is compute() on this laptop, not compute() beside 40 other test files).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/**/*perf.test.ts'], environment: 'node', fileParallelism: false },
});
