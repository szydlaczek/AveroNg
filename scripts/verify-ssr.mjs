import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { JSDOM } from 'jsdom';

const port = 4317;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['dist/playground/server/server.mjs'], {
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let errors = '';
server.stderr.on('data', (data) => {
  errors += data;
});
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(([code]) => {
      throw new Error(`Server exited: ${code}\n${errors}`);
    }),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Server startup timeout')), 15000).unref(),
    ),
  ]);
  const sitemap = await fetch(`${origin}/sitemap.xml`).then((r) => r.text());
  const paths = [...sitemap.matchAll(/<loc>https:\/\/avero-ui\.org(.*?)<\/loc>/g)].map(
    (match) => match[1],
  );
  const routeSource = ts.createSourceFile(
    'app.routes.ts',
    await readFile('projects/playground/src/app/app.routes.ts', 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const expectedPaths = [];
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const properties = node.properties.filter(ts.isPropertyAssignment);
      const path = properties.find((property) => property.name.getText(routeSource) === 'path');
      if (
        path &&
        ts.isStringLiteral(path.initializer) &&
        properties.some((property) => property.name.getText(routeSource) === 'loadComponent')
      ) {
        expectedPaths.push('/' + path.initializer.text);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(routeSource);
  assert.ok(expectedPaths.length > 0, 'Discover documentation routes');
  assert.deepEqual(
    [...paths].sort(),
    expectedPaths.sort(),
    'Sitemap must cover every documentation route exactly once',
  );
  assert.ok(paths.includes('/input-otp'));
  assert.ok(paths.includes('/input-mask'));
  assert.ok(paths.includes('/input-group'));
  assert.ok(paths.includes('/icon-field'));
  assert.ok(paths.includes('/color-picker'));
  assert.ok(paths.includes('/cascade-select'));
  assert.ok(paths.includes('/auto-complete'));
  assert.ok(paths.includes('/progress-spinner'));
  assert.ok(paths.includes('/progress-bar'));
  assert.ok(paths.includes('/chip'));
  assert.ok(paths.includes('/block-ui'));
  assert.ok(paths.includes('/badge'));
  assert.ok(paths.includes('/avatar'));
  assert.ok(paths.includes('/auto-focus'));
  assert.ok(paths.includes('/animate-on-scroll'));
  assert.ok(paths.includes('/image-compare'));
  assert.ok(paths.includes('/image'));
  assert.ok(paths.includes('/galleria'));
  assert.ok(paths.includes('/carousel'));
  assert.ok(paths.includes('/toast'));
  assert.ok(paths.includes('/message'));
  assert.ok(paths.includes('/chart'));
  assert.ok(paths.includes('/tiered-menu'));
  assert.ok(paths.includes('/panel-menu'));
  assert.ok(paths.includes('/mega-menu'));
  assert.ok(paths.includes('/menubar'));
  assert.ok(paths.includes('/menu'));
  assert.ok(paths.includes('/dock'));
  assert.ok(paths.includes('/context-menu'));
  assert.ok(paths.includes('/breadcrumb'));
  assert.ok(paths.includes('/file-upload'));
  assert.ok(paths.includes('/tooltip'));
  assert.ok(paths.includes('/popover'));
  assert.ok(paths.includes('/dynamic-dialog'));
  assert.ok(paths.includes('/drawer'));
  assert.ok(paths.includes('/dialog'));
  assert.ok(paths.includes('/confirm-popup'));
  assert.ok(paths.includes('/confirm-dialog'));
  assert.ok(paths.includes('/scroll-panel'));
  assert.ok(paths.includes('/fieldset'));
  assert.ok(paths.includes('/splitter'));
  assert.ok(paths.includes('/toolbar'));
  assert.ok(paths.includes('/tabs'));
  await Promise.all(
    paths.map(async (path) => {
      const response = await fetch(origin + path);
      assert.equal(response.status, 200, path);
      const html = await response.text();
      const dom = new JSDOM(html);
      const document = dom.window.document;
      assert.ok(
        document.querySelector('h1')?.textContent?.trim(),
        `${path}: server-rendered heading`,
      );
      assert.match(document.title, /\| Avero UI Angular Components$/);
      assert.ok(document.querySelector('meta[name="description"]')?.content.length > 60);
      assert.equal(
        document.querySelector('link[rel="canonical"]')?.href,
        `https://avero-ui.org${path}`,
      );
      assert.equal(
        document.querySelector('meta[property="og:url"]')?.content,
        `https://avero-ui.org${path}`,
      );
      assert.ok(document.querySelector('[ngh]'), `${path}: hydration data`);
      dom.window.close();
    }),
  );
  for (const [path, destination] of [
    ['/', '/input'],
    ['/float-label', '/input#float-label'],
  ]) {
    const response = await fetch(origin + path, { redirect: 'manual' });
    assert.equal(response.status, 301);
    assert.ok(response.headers.get('location').endsWith(destination));
  }
  const missing = await fetch(`${origin}/does-not-exist`);
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /noindex, follow/);
  assert.equal((await fetch(`${origin}/missing.js`)).status, 404);
  assert.match(
    await fetch(`${origin}/robots.txt`).then((r) => r.text()),
    /Sitemap: https:\/\/avero-ui.org\/sitemap.xml/,
  );
  const pageResponse = await fetch(`${origin}/accordion?source=test`);
  assert.equal(pageResponse.headers.get('cache-control'), 'no-cache');
  const html = await pageResponse.text();
  assert.match(html, /href="https:\/\/avero-ui.org\/accordion"/);
  const assetDom = new JSDOM(html);
  const script = assetDom.window.document.querySelector('script[src]')?.getAttribute('src');
  const stylesheet = assetDom.window.document
    .querySelector('link[rel="stylesheet"]')
    ?.getAttribute('href');
  assetDom.window.close();
  assert.ok(script);
  const asset = await fetch(`${origin}/${script}`);
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('content-type'), /javascript/);
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  assert.ok(stylesheet);
  const css = await fetch(`${origin}/${stylesheet}`);
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
  assert.equal(css.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  const favicon = await fetch(`${origin}/favicon.ico`);
  assert.equal(favicon.status, 200);
  assert.equal(favicon.headers.get('cache-control'), 'public, max-age=3600');
  assert.equal(errors, '', `SSR errors: ${errors}`);
  console.log(
    `SSR verified: ${paths.length} pages, metadata, hydration data, redirects, 404, assets and sitemap.`,
  );
} finally {
  server.kill();
}
