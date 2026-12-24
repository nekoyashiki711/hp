import type { APIRoute } from 'astro';
import { getPosts, seriesOf, isoDate } from '../../lib/blog';
import { CATEGORIES, SERIES, categoryPath } from '../../config/blog';

// コラムだけのサイトマップ（/blog/sitemap.xml）。WordPress のサイトマップとは別なので、
// Google Search Console の「サイトマップ」に https://nekoyashiki.life/blog/sitemap.xml を追加してください。
export const GET: APIRoute = async ({ site }) => {
  const posts = (await getPosts()).filter((p) => !p.data.draft);
  const latest = (list: typeof posts) => (list[0] ? isoDate(list[0].data.updated ?? list[0].data.date) : undefined);
  const urls: { loc: string; lastmod?: string }[] = [{ loc: '/blog/', lastmod: latest(posts) }];
  for (const k of Object.keys(SERIES) as (keyof typeof SERIES)[]) {
    const list = posts.filter((p) => seriesOf(p) === k);
    if (list.length) urls.push({ loc: SERIES[k].path, lastmod: latest(list) });
  }
  for (const c of CATEGORIES) {
    const list = posts.filter((p) => p.data.category === c.name);
    if (list.length) urls.push({ loc: categoryPath(c.name), lastmod: latest(list) });
  }
  for (const p of posts) urls.push({ loc: `/blog/${p.id}/`, lastmod: isoDate(p.data.updated ?? p.data.date) });
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${new URL(u.loc, site).href}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
