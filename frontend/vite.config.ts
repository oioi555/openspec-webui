import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { paraglideVitePlugin } from '@inlang/paraglide-js';

const debugSourcemap = process.env.OPENSPEC_WEBUI_SOURCEMAP === '1';

export default defineConfig({
  plugins: [
    tailwindcss(),
    svelte(),
    paraglideVitePlugin({
      project: path.resolve(import.meta.dirname, './project.inlang'),
      outdir: path.resolve(import.meta.dirname, './src/lib/paraglide'),
      strategy: ['custom-openspec-locale', 'preferredLanguage', 'baseLocale'],
      // paraglide 3 defaults the Vite plugin to virtual modules; tests and typecheck read the generated files on disk.
      outputStructure: 'message-modules',
      emitTsDeclarations: true,
      emitGitIgnore: false,
      emitPrettierIgnore: false,
      emitReadme: false,
      isServer: 'import.meta.env.SSR',
    }),
  ],
  root: path.resolve(import.meta.dirname, '.'),
  resolve: {
    alias: {
      $lib: path.resolve(import.meta.dirname, './src/lib'),
    },
  },
  base: '/',
  build: {
    outDir: '../dist-frontend',
    emptyOutDir: true,
    sourcemap: debugSourcemap,
    // Keep libraries and translated messages out of the app script, which would
    // otherwise exceed Vite's 500 kB warning limit.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /[\\/]node_modules[\\/]/ },
            { name: 'messages', test: /[\\/]lib[\\/]paraglide[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 3002,
    proxy: {
      '/api': 'http://127.0.0.1:3001',
      '/ws': {
        target: 'ws://127.0.0.1:3001',
        ws: true,
      },
    },
  },
});
