import type { APIRoute } from 'astro';
import { prayerFeed } from '@/lib/feed';
import { prayerTags, publishedPrayers } from '@/lib/prayers';

export async function getStaticPaths() {
  return prayerTags(await publishedPrayers()).map((tag) => ({
    params: { tag: tag.id },
    props: { tag },
  }));
}

export const GET: APIRoute = ({ props }) =>
  prayerFeed(props.tag.prayers, props.tag.label);
