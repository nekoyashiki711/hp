import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORY_NAMES } from './config/blog';

// コラム（ブログ）記事：src/content/blog/ に .md を置くと公開されます。
// ファイル名がURLになります（例 hogo-neko.md → /blog/hogo-neko/）。先頭が _ のファイルは無視します。
const blog = defineCollection({
  loader: glob({ pattern: ['**/*.md', '!**/_*.md'], base: './src/content/blog' }),
  schema: z.object({
    title: z.string().max(60),
    description: z.string().max(140),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    // カテゴリは1つ。使えるカテゴリは src/config/blog.ts
    category: z.enum(CATEGORY_NAMES),
    tags: z.array(z.string()).default([]),
    // アイキャッチ（public/ からのパス。1200×630。未設定なら共通の画像）と、その説明（代替テキスト）
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    // 記事の下に「まずは、お話から。」の相談の帯を出すか（仕事に関係する記事だけ true）
    cta: z.boolean().default(false),
    // 同じ日付の記事の並び順（大きいほど上）
    order: z.number().default(0),
    // 広告料・紹介料をいただいた記事は true（「PR」表記が自動で入ります。景品表示法のステマ規制への対応）
    pr: z.boolean().default(false),
    sponsor: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
