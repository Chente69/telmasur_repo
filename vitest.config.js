import { defineConfig } from 'vitest/config';
export default defineConfig({
    test: {
        environment: 'node',
        include: ['src/**/*.spec.ts', 'pruebas/**/*.spec.ts'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'lcov'],
            include: ['src/**/*.ts'],
            exclude: ['src/main.ts'],
        },
    },
});
//# sourceMappingURL=vitest.config.js.map