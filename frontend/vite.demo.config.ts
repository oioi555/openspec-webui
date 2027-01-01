import path from 'path';
import { defineConfig, mergeConfig } from 'vite';

import appConfig from './vite.config.ts';

/** The browser demo: the app with `src/demo/platform.ts` in place of the local server. */
export default defineConfig(
  mergeConfig(appConfig, {
    // Relative, so that the demo works below any address.
    base: './',
    resolve: {
      alias: [
        { find: /^(?:\$lib|\.{1,2})\/platform$/, replacement: path.resolve(import.meta.dirname, './src/demo/platform.ts') },
      ],
    },
    build: { outDir: '../dist-demo' },
  }),
);
