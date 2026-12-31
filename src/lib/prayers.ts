import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { slug } from 'github-slugger';
import { series } from './site';

export type Prayer = CollectionEntry<'prayers'>;
export const prayersPerPage = 5;

export function prayerPath(prayer: Prayer) {
  return `/prayer/${prayer.id}`;
}

export function pagePath(page: number) {
  return page === 1 ? '/prayer' : `/prayer/page/${page}`;
}

export function tagPath(tag: string) {
  return `/tags/${encodeURIComponent(tag)}`;
}

export async function publishedPrayers() {
  const prayers = await getCollection('prayers');
  for (const prayer of prayers) {
    const [name, id, ...extra] = prayer.id.split('/');
    if (
      !name ||
      !Object.hasOwn(series, name) ||
      !id ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
      extra.length
    ) {
      throw new Error(`Invalid prayer path: ${prayer.id}`);
    }
  }
  return prayers
    .filter(({ data }) => !data.draft)
    .sort(
      (a, b) =>
        b.data.date.localeCompare(a.data.date) ||
        a.id.localeCompare(b.id, 'en'),
    );
}

export async function prayerAuthors(prayer: Prayer) {
  return Promise.all(
    (prayer.data.authors?.map(({ id }) => id) ?? ['default']).map(
      async (id) => {
        const author = await getEntry('authors', id);
        if (!author) throw new Error(`Unknown author ${id} on ${prayer.id}`);
        return author;
      },
    ),
  );
}

export function prayerTags(prayers: Prayer[]) {
  const tags = new Map<
    string,
    { id: string; label: string; prayers: Prayer[] }
  >();
  for (const prayer of prayers) {
    for (const label of prayer.data.tags) {
      const id = slug(label);
      if (!id) throw new Error(`Empty tag slug: ${label} on ${prayer.id}`);
      const group = tags.get(id) ?? { id, label, prayers: [] };
      if (!group.prayers.includes(prayer)) group.prayers.push(prayer);
      tags.set(id, group);
    }
  }
  return [...tags.values()].sort(
    (a, b) => b.prayers.length - a.prayers.length || a.id.localeCompare(b.id),
  );
}
