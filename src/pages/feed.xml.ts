import { prayerFeed } from '@/lib/feed';
import { publishedPrayers } from '@/lib/prayers';

export async function GET() {
  return prayerFeed(await publishedPrayers());
}
