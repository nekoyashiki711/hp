import type { APIRoute } from 'astro';
import { getPosts, isoDate, imageOf } from '../../lib/blog';
import { CATEGORIES, categoryPath } from '../../config/blog';

// コラムだけのサイトマップ（/blog/sitemap.xml）。WordPress のサイトマップとは別なので、
// Google Search Console の「サイトマップ」に https://nekoyashiki.life/blog/sitemap.xml を追加してください。
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const posts = (await getPosts()).filter((p) => !p.data.draft);
  const latest = (list: typeof posts) => (list[0] ? isoDate(list[0].data.updated ?? list[0].data.date) : undefined);
  const urls: { loc: string; lastmod?: string; image?: string; title?: string }[] = [{ loc: '/blog/', lastmod: latest(posts) }];
  for (const c of CATEGORIES) {
    const list = posts.filter((p) => p.data.category === c.name);
    if (list.length) urls.push({ loc: categoryPath(c.name), lastmod: latest(list) });
  }
  for (const p of posts) urls.push({ loc: `/blog/${p.id}/`, lastmod: isoDate(p.data.updated ?? p.data.date), image: imageOf(p), title: p.data.imageAlt ?? p.data.title });
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map(
    (u) =>
      `  <url><loc>${new URL(u.loc, site).href}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}${u.image ? `<image:image><image:loc>${new URL(u.image, site).href}</image:loc></image:image>` : ''}</url>`,
  )
  .join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
