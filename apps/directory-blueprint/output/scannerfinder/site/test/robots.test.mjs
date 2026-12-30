// Run after `npm run build`: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const robots = fs.readFileSync('dist/robots.txt', 'utf8');
const blocked = [...robots.matchAll(/^Disallow:\s*(\S+)/gm)].map((m) => m[1]);
const isBlocked = (p) => blocked.some((b) => p.startsWith(b));

test('claim links (behind the Cloudflare challenge) are closed to crawlers', () => {
  assert.ok(isBlocked('/claim/'));
  assert.ok(isBlocked('/claim/?listing=x&business=y'));
});

test('no sitemap URL is blocked by robots.txt', () => {
  const urls = fs.readdirSync('dist').filter((f) => /^sitemap-\d+\.xml$/.test(f))
    .flatMap((f) => [...fs.readFileSync(`dist/${f}`, 'utf8').matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname));
  assert.ok(urls.length > 0);
  assert.deepEqual(urls.filter(isBlocked), []);
});
