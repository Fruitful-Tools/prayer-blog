import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { createIndex, close } from 'pagefind';

const dist = 'dist';
const ignored = new Set([
  '404.html',
  '_headers',
  '_redirects',
  '_release.json',
  'sw.js',
]);
const publishedPrayer = /^prayer\/(?!page\/)[^/]+\/[^/]+\.html$/;

async function files() {
  const entries = await readdir(dist, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'),
    )
    .sort();
}

function assetPath(file) {
  if (file === 'index.html') return '/';
  const path = file.endsWith('.html') ? file.slice(0, -5) : file;
  return '/' + path.split('/').map(encodeURIComponent).join('/');
}

function check(errors) {
  if (errors.length) throw new Error(errors.join('\n'));
}

const created = await createIndex();
try {
  check(created.errors);
  const index = created.index;
  const prayerFiles = (await files()).filter((file) =>
    publishedPrayer.test(file),
  );
  if (!prayerFiles.length) throw new Error('No prayer pages to index');
  for (const file of prayerFiles) {
    const content = await readFile(join(dist, file), 'utf8');
    if (!content.includes('data-pagefind-body'))
      throw new Error(`Missing reader content: ${file}`);
    check((await index.addHTMLFile({ url: assetPath(file), content })).errors);
  }
  check(
    (await index.writeFiles({ outputPath: join(dist, 'pagefind') })).errors,
  );
  console.log(`Indexed ${prayerFiles.length} prayer bodies with Pagefind.`);
} finally {
  await close();
}

const assets = [];
for (const file of await files()) {
  if (ignored.has(file)) continue;
  const body = await readFile(join(dist, file));
  const integrity =
    'sha256-' + createHash('sha256').update(body).digest('base64');
  assets.push({
    path: assetPath(file),
    integrity,
    document: file.endsWith('.html'),
  });
}

const repair = process.env.PRAYER_REPAIR_SW === '1';
const worker = await readFile(
  new URL(repair ? './repair-sw.js' : './sw.js', import.meta.url),
  'utf8',
);
const version = createHash('sha256')
  .update(JSON.stringify(assets))
  .update(worker)
  .digest('hex');
await writeFile(
  join(dist, 'sw.js'),
  repair
    ? worker
    : `const offlineRelease = ${JSON.stringify({ version, assets })};\n${worker}`,
);
console.log(
  `Prepared offline release ${version.slice(0, 12)} with ${assets.length} verified assets.`,
);
