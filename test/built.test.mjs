import { createHash } from 'node:crypto';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file) => readFileSync(file, 'utf8');
const output = 'dist/';
const current = 'https://prayer.fruitful-tools.com';
const prayers = globSync('dist/prayer/*/*.html').filter(
  (file) => !file.startsWith('dist/prayer/page/'),
);
const release = JSON.parse(
  read(output + 'sw.js')
    .split('\n')[0]
    .slice('const offlineRelease = '.length, -1),
);

describe('Prayer release', () => {
  it('publishes only eligible source and pairs each reader with a slashless canonical and date', () => {
    const published = globSync('data/prayer/*/*.md').filter(
      (file) => !/^draft:\s*true\s*$/m.test(read(file)),
    );
    expect(prayers.sort()).toEqual(
      published
        .map((file) =>
          file.replace(/^data\//, output).replace(/\.md$/, '.html'),
        )
        .sort(),
    );
    for (const file of prayers) {
      const html = read(file);
      const path = file.slice(output.length - 1, -'.html'.length);
      expect(html).toContain(`rel="canonical" href="${current}${path}"`);
      expect(html).toMatch(/<time datetime="\d{4}-\d{2}-\d{2}">/);
      expect(html).toContain('data-prayer-body');
      expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    }
  });

  it('keeps the installed app launch address and same-origin registration scope', () => {
    const manifest = JSON.parse(read(output + 'manifest.webmanifest'));
    expect(manifest).toMatchObject({
      id: '/',
      start_url: '/',
      display: 'standalone',
      lang: 'zh-TW',
    });
    for (const icon of manifest.icons)
      expect(existsSync('dist' + icon.src)).toBe(true);
    expect(read(output + 'offline.js')).toMatch(
      /register\('\/sw\.js',\s*\{\s*scope: '\/'/,
    );
  });

  it('covers every prayer, tag, listing, reader asset and search-index fragment in the offline snapshot', () => {
    const paths = new Set(release.assets.map(({ path }) => path));
    expect(paths.size).toBe(release.assets.length);
    expect(paths.has('/')).toBe(true);
    expect(paths.has('/offline')).toBe(true);
    for (const file of globSync('dist/**/*', {
      exclude: ['dist/_headers', 'dist/sw.js', 'dist/404.html'],
    })) {
      if (!/\.[^./]+$/.test(file)) continue;
      const path =
        file === 'dist/index.html'
          ? '/'
          : file.slice(output.length - 1).replace(/\.html$/, '');
      expect(paths.has(path)).toBe(true);
    }
    for (const { path, integrity, document } of release.assets) {
      const file =
        path === '/'
          ? 'index.html'
          : decodeURIComponent(path.slice(1)) + (document ? '.html' : '');
      const hash = createHash('sha256')
        .update(readFileSync(output + file))
        .digest('base64');
      expect(integrity).toBe(`sha256-${hash}`);
    }
  });

  it('marks quoted English passages as English while leaving Chinese quotes unmarked', () => {
    const about = read(output + 'about.html');
    expect(about).toMatch(/<blockquote lang="en">\s*<p>People go to God/);
    expect(about).toMatch(
      /<blockquote lang="en">\s*<p>Prayer the church's banquet/,
    );
    expect(about.match(/<blockquote lang="en">/g)).toHaveLength(4);
    const chinese = read(output + 'prayer/for-children/day1.html');
    expect(chinese).not.toContain('<blockquote lang="en">');
    expect(chinese).toContain('<blockquote>');
  });

  it('generates the advertised feeds and excludes utility pages from the sitemap', () => {
    const sitemap = read(output + 'sitemap.xml');
    expect(sitemap).not.toMatch(
      /\/prayer\/page\/1<|\/offline<|\/search<|\/404</,
    );
    const mainFeed = read(output + 'feed.xml');
    expect(mainFeed.match(/<item>/g)).toHaveLength(prayers.length);
    for (const tagPage of globSync('dist/tags/*.html')) {
      const tag = tagPage.slice(0, -'.html'.length);
      const tagFeed = read(tag + '/feed.xml');
      expect(tagFeed).toContain('<rss');
      expect(tagFeed).toContain('<item>');
      expect(read(tagPage)).toContain(
        `href="/${tag.slice(output.length)}/feed.xml"`,
      );
    }
  });
});
