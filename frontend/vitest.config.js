import { defineConfig } from 'vitest/config';
import viteConfig from './vite.config.js';

export default defineConfig({
  ...viteConfig,
  test: {
    environment: 'jsdom',
    globals: true,
    coverage: {
      provider: 'v8',
      include: [
        'src/components/PropertyFilters.js',
        'src/components/Pagination.js',
        'src/components/PropertyCard.jsx',
      ],
      reporter: ['text', 'html'],
      skipFull: false,
      thresholds: {
        perFile: true,
        lines: 70,
        statements: 70,
      },
    },
  },
});
