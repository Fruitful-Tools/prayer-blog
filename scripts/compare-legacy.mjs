import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'parse5';

const legacy = process.argv[2];
if (!legacy)
  throw new Error('Usage: node scripts/compare-legacy.mjs /path/to/legacy/out');

const read = (file) => readFileSync(file, 'utf8');
const attr = (node, name) =>
  node?.attrs?.find((item) => item.name === name)?.value;
function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}
const first = (node, predicate) => [...walk(node)].find(predicate);
const text = (node) =>
  [...walk(node)]
    .map((item) => item.value ?? '')
    .join('')
    .replace(/\s/gu, '');
const sourceLinks = (node) =>
  [...walk(node)]
    .filter((item) => item.tagName === 'a' && text(item))
    .map((item) => attr(item, 'href'));
const structural = (node) =>
  [...walk(node)]
    .filter((item) =>
      ['blockquote', 'br', 'li', 'em', 'strong'].includes(item.tagName),
    )
    .map((item) => [item.tagName, text(item)]);

const expectedFiles = globSync(join(legacy, 'prayer/*/*.html'))
  .map((file) => relative(legacy, file))
  .filter((file) => !file.startsWith('prayer/page/'))
  .sort();
const actualFiles = globSync('dist/prayer/*/*.html')
  .map((file) => relative('dist', file))
  .filter((file) => !file.startsWith('prayer/page/'))
  .sort();

assert.deepEqual(actualFiles, expectedFiles, 'Canonical prayer inventory');
let q5 = 0;
let defaultAuthor = 0;
for (const file of expectedFiles) {
  const old = parse(read(join(legacy, file)));
  const modern = parse(read(join('dist', file)));
  const oldArticle = first(old, (node) => node.tagName === 'article');
  const newArticle = first(modern, (node) => node.tagName === 'article');
  const oldBody = first(oldArticle, (node) =>
    attr(node, 'class')?.split(' ').includes('prose'),
  );
  const newBody = first(
    newArticle,
    (node) => attr(node, 'data-prayer-body') !== undefined,
  );
  assert.equal(text(newBody), text(oldBody), `${file} body text`);
  assert.deepEqual(
    structural(newBody),
    structural(oldBody),
    `${file} verse and quotation structure`,
  );
  assert.deepEqual(
    sourceLinks(newBody),
    sourceLinks(oldBody),
    `${file} sources and internal references`,
  );
  const heading = (article) =>
    text(first(article, (node) => node.tagName === 'h1'));
  assert.equal(heading(newArticle), heading(oldArticle), `${file} title`);
  const time = (article) =>
    attr(
      first(article, (node) => node.tagName === 'time'),
      'datetime',
    ).slice(0, 10);
  assert.equal(time(newArticle), time(oldArticle), `${file} date`);
  const author = first(newArticle, (node) => attr(node, 'class') === 'author');
  assert.ok(text(oldArticle).includes(text(author)), `${file} attribution`);
  if (text(author) === 'Q5Prayer') q5++;
  else if (text(author) === 'SchwanndenKuo') defaultAuthor++;
  else throw new Error(`${file} has an unexpected author`);
}
assert.deepEqual(
  JSON.parse(read('dist/manifest.webmanifest')),
  JSON.parse(read(join(legacy, 'manifest.webmanifest'))),
);
console.log(
  `Compared ${expectedFiles.length} prayer routes, headings, dates, bodies, Scripture structure, links and the installed manifest. Authors: ${q5} Q5, ${defaultAuthor} default.`,
);
