import type { APIRoute } from 'astro';
import { getPosts } from '../../lib/blog';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const posts = (await getPosts()).filter((p) => !p.data.draft).slice(0, 30);
  const items = posts
    .map((p) => {
      const link = new URL(`/blog/${p.id}/`, site).href;
      return `    <item><title>${esc(p.data.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${p.data.date.toUTCString()}</pubDate><category>${esc(p.data.category)}</category><description>${esc(p.data.description)}</description></item>`;
    })
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>nekoyashiki コラム</title>
    <link>${new URL('/blog/', site).href}</link>
    <description>宮城県仙台市の nekoyashiki（ねこやしき）のコラム。猫・地方・趣味・制度と暮らし・これまでのこと</description>
    <language>ja</language>
    <atom:link href="${new URL('/blog/rss.xml', site).href}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${(posts[0]?.data.updated ?? posts[0]?.data.date ?? new Date()).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
