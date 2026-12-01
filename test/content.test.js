import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { textiles, sources } from '../data/textiles.js';
import { validateContent } from '../core.js';

test('every published field note has complete sections and resolvable claim-level citations', () => {
  assert.equal(textiles.length, 8);
  assert.ok(sources.some(source => source.id === 'unep-textile-roadmap'));
  assert.ok(new Set(textiles.map(textile => textile.region)).size >= 6);
  assert.deepEqual(validateContent(textiles, sources), []);
  for (const textile of textiles) {
    assert.ok(new Set(textile.sourceIds).size >= 2, `${textile.id}: needs complementary references`);
  }
});

test('the Pages staging allowlist includes every locally referenced module and HTML asset', async () => {
  const runtime = ['index.html', 'styles.css', 'app.js', 'core.js', 'assets/mark.svg', 'data/textiles.js'];
  const root = new URL('../', import.meta.url);
  for (const file of runtime) await readFile(new URL(file, root));
  const html = await readFile(new URL('index.html', root), 'utf8');
  for (const match of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
    if (/^(?:https?:|\.\/$)/.test(match[1])) continue;
    assert.ok(runtime.includes(match[1]), `Unstaged HTML asset: ${match[1]}`);
  }
  const js = await readFile(new URL('app.js', root), 'utf8');
  for (const match of js.matchAll(/from ['"]\.\/([^'"]+)['"]/g)) {
    assert.ok(runtime.includes(match[1]), `Unstaged module: ${match[1]}`);
  }
});
