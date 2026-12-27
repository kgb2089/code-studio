import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30000,
    // 내보내는 교재에 넣는 모양은 글자로 읽으므로 비우지 않는다.
    css: { include: [/textbook\/page\.css/] },
  },
});
