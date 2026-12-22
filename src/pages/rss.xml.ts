import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts';
import { profile } from '../data/profile';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: `${profile.name}: writing`,
    description: 'Technical articles on fuzzing, AI security, vulnerability research and security automation.',
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title, description: p.data.description, pubDate: p.data.date,
      link: `/writing/${p.id}/`, categories: p.data.tags,
    })),
  });
}
