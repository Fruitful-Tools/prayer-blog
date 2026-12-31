import rss from '@astrojs/rss';
import { prayerPath, type Prayer } from './prayers';
import { site } from './site';

export function prayerFeed(prayers: Prayer[], title = site.title) {
  return rss({
    title,
    description: site.description,
    site: site.origin,
    customData: `<language>${site.language}</language>`,
    items: prayers.map((prayer) => ({
      title: prayer.data.title,
      description: prayer.data.summary,
      pubDate: new Date(prayer.data.date),
      categories: prayer.data.tags,
      link: prayerPath(prayer),
    })),
  });
}
