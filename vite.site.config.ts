import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { readFileSync, copyFileSync } from 'node:fs';
import type { Catalog } from './src/lib/types';

const catalog = JSON.parse(readFileSync(new URL('./server/fixtures/catalog.json', import.meta.url), 'utf8')) as Catalog;
const publicPaths = ['/', '/countries', '/about', '/contact', ...catalog.countries.filter(country => country.published).map(country => `/countries/${country.slug}`)];
const sitemapXml = (origin: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicPaths.map(path => `  <url><loc>${new URL(path, origin).href}</loc></url>`).join('\n')}\n</urlset>\n`;

function seoAssets(origin: string): Plugin {
  const robotsText = () => {
    const rules = readFileSync(new URL('./public/robots.txt', import.meta.url), 'utf8').replace(/^Sitemap:.*(?:\r?\n)?/gm, '').trimEnd();
    return `${rules}${origin ? `\n\nSitemap: ${origin}/sitemap.xml` : ''}\n`;
  };
  return {
    name: 'meridian-seo-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0];
        if (path === '/sitemap.xml') {
          response.setHeader('Content-Type', 'application/xml; charset=utf-8');
          response.end(sitemapXml(origin || 'http://localhost:5174'));
        } else if (path === '/robots.txt') {
          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.end(robotsText());
        } else next();
      });
    },
    generateBundle(_options, bundle) {
      delete bundle['robots.txt'];
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsText() });
      if (origin) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(origin) });
    },
    closeBundle() {
      // Copy .htaccess to dist directory for Apache hosting
      try {
        copyFileSync(
          new URL('./public/.htaccess', import.meta.url),
          new URL('./dist/.htaccess', import.meta.url)
        );
      } catch (error) {
        // If .htaccess doesn't exist, silently continue
        console.log('Note: .htaccess file not copied (may not exist)');
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Local .env files are gitignored and are not available on Cloudflare Pages.
  // Default production builds to static mode; full-stack hosts can opt in with
  // an explicit VITE_STATIC_MODE=false environment variable.
  const staticMode = process.env.VITE_STATIC_MODE ?? env.VITE_STATIC_MODE ?? (mode === 'production' ? 'true' : 'false');
  const isStatic = staticMode === 'true';
  const explicitSiteUrl = env.VITE_SITE_URL || process.env.VITE_SITE_URL || '';
  const fallbackFrontendUrl = env.FRONTEND_URL || process.env.FRONTEND_URL || '';
  const siteUrl = explicitSiteUrl || (mode !== 'production' || fallbackFrontendUrl.startsWith('https://') ? fallbackFrontendUrl : '');
  const site = siteUrl ? new URL(siteUrl) : undefined;
  if (site && !['http:', 'https:'].includes(site.protocol)) throw new Error('VITE_SITE_URL must use HTTP or HTTPS.');
  if (mode === 'production' && site && site.protocol !== 'https:') throw new Error('VITE_SITE_URL must use HTTPS in production.');
  const origin = site?.origin ?? '';
  const proxy = isStatic ? undefined : { '/api': { target: process.env.PMO_DEV_API || env.PMO_DEV_API || 'http://127.0.0.1:8787' } };
  return {
    // Ensure the application sees the same resolved value used for build-time
    // configuration, including the production default when no env file exists.
    define: { 'import.meta.env.VITE_STATIC_MODE': JSON.stringify(staticMode) },
    plugins: [react(), tailwind(), seoAssets(origin)],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { host: '0.0.0.0', port: 5174, strictPort: true, ...(proxy ? { proxy } : {}) },
    preview: { host: '0.0.0.0', ...(proxy ? { proxy } : {}) },
    build: {
      chunkSizeWarningLimit: 850,
      rollupOptions: { output: { onlyExplicitManualChunks: true, manualChunks(id) {
        if (/node_modules\/three\//.test(id)) return 'three';
        if (/node_modules\/gsap\//.test(id)) return 'motion';
      } } },
    },
  };
});
