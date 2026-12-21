import { test as base } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const contentTypes = {
  '.avif': 'image/avif',
  '.css': 'text/css',
  '.html': 'text/html',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

async function usingProductionOrigin(distribution, provideFixture) {
  const root = fileURLToPath(new URL(distribution, import.meta.url));
  const routes = [];
  const overrides = new Map();
  let origin;
  const server = createServer(async (incoming, response) => {
    try {
      const url = new URL(incoming.url, origin);
      if (overrides.has(url.pathname)) {
        const entry = overrides.get(url.pathname);
        response.writeHead(entry.status, {
          'Cache-Control': 'no-store', 'Content-Type': entry.contentType, ...entry.headers,
        }).end(entry.body);
        return;
      }
      if (url.pathname.startsWith('/api/')) {
        let body = '';
        for await (const chunk of incoming) body += chunk;
        const request = {
          method: () => incoming.method,
          postData: () => body || null,
          postDataJSON: () => JSON.parse(body),
          url: () => url.href,
        };
        const handlers = routes.filter(({ prefix }) => url.pathname.startsWith(prefix));
        const dispatch = () => {
          const next = handlers.pop();
          if (!next) return response.writeHead(404, { 'Cache-Control': 'no-store' }).end();
          return next.handle({
            request: () => request,
            fallback: dispatch,
            fulfill: ({ status = 200, contentType, body: payload, json, headers }) => response.writeHead(status, {
              'Cache-Control': 'no-store',
              'Content-Type': contentType || 'application/json',
              ...headers,
            }).end(json === undefined ? payload : JSON.stringify(json)),
          });
        };
        await dispatch();
        return;
      }

      const navigation = incoming.headers.accept?.includes('text/html') && !path.extname(url.pathname);
      const pathname = navigation || url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
      const file = path.resolve(root, `.${pathname}`);
      if (path.relative(root, file).startsWith('..')) {
        response.writeHead(404).end();
        return;
      }
      const content = await readFile(file);
      response.writeHead(200, {
        'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        'Content-Type': contentTypes[path.extname(file)] || 'application/octet-stream',
      }).end(content);
    } catch (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  origin = `http://127.0.0.1:${server.address().port}`;

  try {
    await provideFixture({
      origin,
      serveStatic(pathname, contentType, body, { status = 200, headers = {} } = {}) {
        overrides.set(pathname, { contentType, body, status, headers });
      },
      fixturePage: (page) => ({
        addInitScript: (script, args) => page.addInitScript(script, args),
        route(pattern, handle) {
          const prefix = /^\*\*(\/api\/[^*]*)\*{1,2}$/.exec(pattern)?.[1];
          if (!prefix) throw new Error(`Unsupported HTTP fixture route ${pattern}`);
          routes.push({ prefix, handle });
        },
      }),
    });
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  userPwa: async ({}, use) => usingProductionOrigin('../../../dist/', use),
  // eslint-disable-next-line no-empty-pattern
  adminPwa: async ({}, use) => usingProductionOrigin('../../../../frontend-admin/dist/', use),
});
