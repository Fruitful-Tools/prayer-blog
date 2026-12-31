import {
  pagePath,
  prayerPath,
  prayersPerPage,
  prayerTags,
  publishedPrayers,
  tagPath,
} from '@/lib/prayers';
import { site } from '@/lib/site';

export async function GET() {
  const prayers = await publishedPrayers();
  const pages = ['/', '/prayer', '/about', '/projects', '/tags'];
  for (
    let page = 2;
    page <= Math.ceil(prayers.length / prayersPerPage);
    page++
  ) {
    pages.push(pagePath(page));
  }
  pages.push(...prayerTags(prayers).map(({ id }) => tagPath(id)));
  const encode = (path: string) =>
    new URL(path, site.origin).href.replaceAll('&', '&amp;');
  const routes = [
    ...pages.map((path) => `<url><loc>${encode(path)}</loc></url>`),
    ...prayers.map(
      (prayer) =>
        `<url><loc>${encode(prayerPath(prayer))}</loc><lastmod>${prayer.data.lastmod ?? prayer.data.date}</lastmod></url>`,
    ),
  ];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
