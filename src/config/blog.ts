// コラムのカテゴリ（2026-12-24 決定の6つ）
// 記事の .md の category には name を1つだけ書きます。slug はカテゴリページのURL（/blog/category/<slug>/）です。
// 並びはここに書いた順で、タブやカテゴリ一覧に出ます。

export const CATEGORIES = [
  {
    name: 'ねこのはなし',
    slug: 'neko',
    en: 'CATS',
    lead: '屋号の由来にもなった、猫だらけの家のこと。保護猫のことも。',
    description: '宮城県仙台市の nekoyashiki（ねこやしき）のコラム「ねこのはなし」。屋号の由来になった猫だらけの家のこと、保護猫の支援のことを書いています。',
  },
  {
    name: '地方のはなし',
    slug: 'chiho',
    en: 'LOCAL',
    lead: '宮城・東北のまちのこと。地方で働くこと、地方を元気にすること。',
    description: 'nekoyashiki のコラム「地方のはなし」。宮城県大崎市をはじめ、宮城・東北のまちのこと、地方創生や地方で働くことについて書いています。',
  },
  {
    name: '趣味のはなし',
    slug: 'shumi',
    en: 'HOBBY',
    lead: 'ロードバイク、スキー、キャンプ、ゲーム、DJ。仕事の外の時間のこと。',
    description: 'nekoyashiki のコラム「趣味のはなし」。代表のゆっきーが、ロードバイク・スキー・キャンプ・ゲーム・DJなど、仕事の外の時間のことを書いています。',
  },
  {
    name: '政治のはなし',
    slug: 'seiji',
    en: 'POLICY',
    lead: '制度やルールが、地方の仕事と暮らしにどう関わるか。',
    description: 'nekoyashiki のコラム「政治のはなし」。法律や制度の変化が、宮城・地方の仕事と暮らしにどう関わるかを、現場の目線で書いています。',
  },
  {
    name: '昔のはなし',
    slug: 'mukashi',
    en: 'MEMORIES',
    lead: '街フェス、音楽イベント、現場の仕事。これまでのこと。',
    description: 'nekoyashiki のコラム「昔のはなし」。仙台での街フェスや音楽イベント、運送・建築の現場など、代表のこれまでのことを書いています。',
  },
  {
    name: 'その他',
    slug: 'sonota',
    en: 'OTHERS',
    lead: 'お知らせや、どこにも入らないはなし。',
    description: 'nekoyashiki のコラム「その他」。お知らせや、運営しているメディアのことなど、ほかのカテゴリに入らないはなしをまとめています。',
  },
] as const;

export type Category = (typeof CATEGORIES)[number];
export type CategoryName = Category['name'];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name) as unknown as [CategoryName, ...CategoryName[]];

export const categoryOf = (name: string): Category => {
  const c = CATEGORIES.find((x) => x.name === name);
  if (!c) throw new Error(`未登録のカテゴリ: ${name}`);
  return c;
};
export const categoryPath = (name: string) => `/blog/category/${categoryOf(name).slug}/`;

// 記事のファイル名に使えない名前（一覧ページなどのURLと重なるため）
export const RESERVED_SLUGS = ['category', 'images', 'page'];
