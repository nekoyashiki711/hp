// コラムのアイキャッチ画像（1200×630 PNG）を作ります。OGP（SNSでシェアしたときの画像）にも使います。
//   node scripts/make-eyecatch.cjs            … 下の ITEMS をすべて作る
//   node scripts/make-eyecatch.cjs osaki-tohoku … 指定したものだけ作る
// 新しい記事を書いたら ITEMS に1行足して実行し、記事の image: に /blog/images/<slug>.png を書きます。
// 写真を使いたいときは、同じファイル名の 1200×630 の画像で上書きすれば差し替わります。
// 必要なもの：Playwright（npx playwright install chromium）。文字は Google Fonts の Zen Maru Gothic を使います。
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'public', 'blog', 'images');
const CATS = path.join(__dirname, '..', 'public', 'assets', 'cats');
const cat = (name) => fs.readFileSync(path.join(CATS, `cat-${name}.svg`), 'utf8');

const G = '#007f52', D = '#05af6c', M = '#8dcdb4', L = '#f1f8f5';
const S = `fill="none" stroke="${G}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;

// 絵柄（480×420 の中に描く線画）
const MOTIF = {
  neko: () => `<div class="cat">${cat('curl')}</div>`,
  chiho: () => `<svg viewBox="0 0 480 420"><g ${S}>
      <path d="M20 250 L130 130 L200 200 L280 100 L460 250" fill="${L}"/>
      <path d="M250 135 l30 -35 l30 38" stroke="${D}"/>
      <path d="M20 250 H460"/>
      <path d="M40 290 H440 M60 330 H420 M90 370 H390" stroke="${M}"/>
      <path d="M120 250 v-28 m0 0 l-10 -14 m10 14 l10 -14 M180 250 v-24 m0 0 l-9 -12 m9 12 l9 -12 M330 250 v-26 m0 0 l-10 -13 m10 13 l10 -13" stroke="${D}" stroke-width="4"/>
      <circle cx="390" cy="80" r="30" stroke="${D}"/></g></svg>`,
  shumi: () => `<svg viewBox="0 0 480 420"><g ${S}>
      <path d="M10 330 L150 150 L230 240 L330 110 L470 330 Z" fill="${L}" stroke="${M}"/>
      <path d="M300 150 l30 -40 l30 45" stroke="#fff" stroke-width="8"/>
      <circle cx="140" cy="320" r="62"/><circle cx="340" cy="320" r="62"/>
      <path d="M140 320 L200 220 H310 L340 320 M200 220 L250 320 L310 220 M250 320 H140 M190 200 H225 M310 220 l-8 -30 h34"/>
      <circle cx="250" cy="320" r="8" fill="${G}"/></g></svg>`,
  seiji: () => `<svg viewBox="0 0 480 420"><g ${S}>
      <rect x="270" y="40" width="170" height="150" rx="10" fill="#fff"/>
      <path d="M270 82 H440 M310 28 v28 M400 28 v28"/>
      <text x="355" y="158" text-anchor="middle" font-family="Helvetica Neue, Arial" font-size="56" font-weight="700" fill="${G}" stroke="none">2024</text>
      <path d="M30 220 H260 V350 H30 Z" fill="${L}"/>
      <path d="M260 260 H340 L390 305 V350 H260" fill="#fff"/>
      <path d="M285 272 H330 L360 300 H285 Z" stroke="${D}"/>
      <circle cx="95" cy="355" r="28" fill="#fff"/><circle cx="330" cy="355" r="28" fill="#fff"/>
      <path d="M10 395 H470" stroke="${M}"/>
      <path d="M70 270 H200 M70 300 H160" stroke="${D}"/></g></svg>`,
  mukashi: () => `<svg viewBox="0 0 480 420"><g ${S}>
      <circle cx="190" cy="220" r="150" fill="${L}"/>
      <circle cx="190" cy="220" r="110" stroke="${M}"/><circle cx="190" cy="220" r="75" stroke="${M}"/>
      <circle cx="190" cy="220" r="34" fill="#fff" stroke="${D}"/><circle cx="190" cy="220" r="6" fill="${G}"/>
      <path d="M380 60 V250 L320 310" />
      <rect x="360" y="40" width="40" height="26" rx="6" fill="#fff"/>
      <path d="M420 120 q30 20 0 40 M445 100 q50 40 0 80" stroke="${D}"/></g></svg>`,
  sonota: () => `<svg viewBox="0 0 480 420"><g ${S}>
      <path d="M40 220 L190 90 L340 220" />
      <path d="M75 190 V370 H305 V190" fill="${L}"/>
      <path d="M160 370 V290 H220 V370"/>
      <rect x="105" y="220" width="45" height="45" stroke="${D}"/>
      <path d="M370 150 L440 178 V250 C440 300 410 330 370 350 C330 330 300 300 300 250 V178 Z" fill="#fff"/>
      <path d="M342 248 l20 22 l38 -44" stroke="${D}" stroke-width="7"/></g></svg>`,
  open: () => `<svg viewBox="0 0 480 420"><g ${S}>
      <rect x="40" y="70" width="400" height="280" rx="14" fill="#fff"/>
      <path d="M40 120 H440"/><circle cx="75" cy="95" r="7" fill="${M}" stroke="none"/><circle cx="100" cy="95" r="7" fill="${M}" stroke="none"/><circle cx="125" cy="95" r="7" fill="${M}" stroke="none"/>
      <g transform="translate(170 150) scale(2.2)" stroke="${D}" stroke-width="2.6"><path d="M19.5 19.6Q32 12 44.5 19.6L49.5 15.5L50.2 24.5C52.8 29 54 34.5 54 40.5C54 51 44.5 57.5 32 57.5C19.5 57.5 10 51 10 40.5C10 34.5 11.2 29 13.8 24.5L14.5 15.5Z" fill="${L}"/><path d="M23 39h5"/><path d="M36 39h5"/></g></g></svg>`,
};

// slug、カテゴリ（英字・日本語）、画像に入れる見出し（\n で改行）、絵柄
const ITEMS = [
  ['nekoyashiki-yurai', 'CATS', 'ねこのはなし', '屋号は、\n猫屋敷から。', 'neko'],
  ['osaki-tohoku', 'LOCAL', '地方のはなし', '大崎から、\n東北を元気に。', 'chiho'],
  ['shumi-roadbike-ski-camp', 'HOBBY', '趣味のはなし', '坂をのぼって、\n雪をすべって。', 'shumi'],
  ['butsuryu-2024-mondai', 'POLICY', '政治のはなし', '2024年問題は、\n暮らしの問題。', 'seiji'],
  ['2015-machi-fes', 'MEMORIES', '昔のはなし', '2015年、\n仙台で街フェス。', 'mukashi'],
  ['bouhan-times', 'OTHERS', 'その他', '防犯タイムスを\n運営しています。', 'sonota'],
  ['site-open', 'OTHERS', 'その他', 'ホームページを\n公開しました。', 'open'],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = ([, en, ja, title, motif]) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700&display=swap">
<style>
  *{margin:0;box-sizing:border-box}
  body{width:1200px;height:630px;overflow:hidden;background:#f3f8f6;font-family:'Zen Maru Gothic',sans-serif;color:#333;position:relative}
  .blob{position:absolute;right:-120px;top:-160px;width:760px;height:760px;border-radius:50%;background:#e3f1eb}
  .card{position:absolute;inset:40px;background:#fff;border-radius:8px}
  .txt{position:absolute;left:100px;top:110px;width:560px}
  .cat-label{display:flex;align-items:center;gap:16px;font-size:24px;font-weight:700;color:${G}}
  .cat-label::before{content:'';width:40px;height:4px;background:#333}
  .cat-label b{font-family:'Helvetica Neue',Arial,sans-serif;font-weight:400;font-size:18px;letter-spacing:.16em;color:#545454}
  h1{margin-top:40px;font-size:62px;line-height:1.45;font-weight:700;white-space:pre-line;letter-spacing:.02em}
  .foot{position:absolute;left:100px;bottom:92px;display:flex;align-items:center;gap:14px;font-family:'Helvetica Neue',Arial,sans-serif;font-size:20px;letter-spacing:.24em;color:#545454}
  .foot i{width:12px;height:12px;border-radius:50%;background:${D};display:inline-block}
  .motif{position:absolute;right:90px;top:120px;width:440px;height:385px;display:flex;align-items:center;justify-content:center}
  .motif svg{width:100%;height:100%}
  .motif .cat svg{width:520px;height:auto}
</style></head><body>
<div class="blob"></div><div class="card"></div>
<div class="txt"><p class="cat-label"><b>${en}</b>${esc(ja)}</p><h1>${esc(title)}</h1></div>
<div class="motif">${MOTIF[motif]()}</div>
<p class="foot">NEK<i></i>YASHIKI&nbsp;&nbsp;COLUMN</p>
</body></html>`;

(async () => {
  const only = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const item of ITEMS.filter((i) => !only.length || only.includes(i[0]))) {
    await page.setContent(html(item), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `${item[0]}.png`) });
    console.log('作成', `public/blog/images/${item[0]}.png`);
  }
  await browser.close();
})();
