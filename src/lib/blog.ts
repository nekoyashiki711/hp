import { getCollection, type CollectionEntry } from 'astro:content';
import { RESERVED_SLUGS } from '../config/blog';

export type Post = CollectionEntry<'blog'>;

/** 公開する記事（draft: true は開発中だけ表示）を新しい順に。同じ日付は order の大きい順 */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', (p) => import.meta.env.DEV || !p.data.draft);
  for (const p of posts) {
    if (RESERVED_SLUGS.includes(p.id)) throw new Error(`記事のファイル名「${p.id}」は一覧ページのURLと重なるので使えません`);
  }
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || b.data.order - a.data.order);
}

/** 同じカテゴリの記事を優先し、足りなければ新しい記事から（最大 n 本） */
export function relatedPosts(post: Post, all: Post[], n = 3): Post[] {
  const others = all.filter((p) => p.id !== post.id && !p.data.draft);
  const same = others.filter((p) => p.data.category === post.data.category);
  const rest = others.filter((p) => p.data.category !== post.data.category);
  return [...same, ...rest].slice(0, n);
}

/** アイキャッチ画像（未設定なら共通の OGP 画像） */
export const imageOf = (p: Post) => p.data.image ?? '/blog/og.png';

export const fmtDate = (d: Date) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
