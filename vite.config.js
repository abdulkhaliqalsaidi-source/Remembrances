const { defineConfig } = require('vite');
const vue = require('@vitejs/plugin-vue');
const vuetify = require('vite-plugin-vuetify');
const path = require('node:path');

/**
 * Injects strict Content-Security-Policy appropriate for dev (Vite HMR) vs packaged production (offline).
 */
function cspPlugin() {
  return {
    name: 'athkar-csp-plugin',
    transformIndexHtml(html, ctx) {
      const isDev = Boolean(ctx.server);
      const csp = isDev
        ? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; media-src 'self' data:; connect-src 'self' ws://localhost:5173 http://localhost:5173;"
        : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; media-src 'self' data:; connect-src 'self';";
      return html.replace(
        '<!-- CSP_META -->',
        `<meta http-equiv="Content-Security-Policy" content="${csp}">`
      );
    },
  };
}

module.exports = defineConfig({
  base: './',
  plugins: [
    vue(),
    vuetify({ autoImport: true }),
    cspPlugin(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
