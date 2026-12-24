// 公開中の nekoyashiki.life（WordPress）から、共通の見た目（スタイル・猫の動き・ヘッダー・メニュー・フッター）を
// 取り出して src/live/ に保存します。コラム（/blog/）はこれを使ってページを組み立てるので、
// WordPress 側でデザインを変えても、これを実行してビルドし直せばコラムも同じ見た目になります。
//   node scripts/sync-live-shell.mjs           … 取り出して保存（公開の手順でも毎回実行）
//   node scripts/sync-live-shell.mjs --check   … 取り出せるかだけ確認（保存しない）
// 取り出せなかったときは、保存済みの src/live/ をそのまま使います（エラーにはしません）。
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SOURCE = process.env.LIVE_SOURCE || 'https://nekoyashiki.life/works/';
const OUT = fileURLToPath(new URL('../src/live/', import.meta.url));
const check = process.argv.includes('--check');

function fetchHtml(url) {
  // GitHub Actions の中でも手元でも動くように curl で取得します
  return execFileSync('curl', ['-sSfL', '--max-time', '30', url], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
}

function cut(html, start, end, from = 0) {
  const s = html.indexOf(start, from);
  if (s < 0) throw new Error(`見つかりません: ${start}`);
  const e = html.indexOf(end, s + start.length);
  if (e < 0) throw new Error(`見つかりません: ${end}`);
  return { text: html.slice(s, e), start: s, end: e };
}

function extract(html) {
  // 1) WordPress のテンプレートに入っている共通スタイルと動き（猫・カーソル・ローディングなど）
  const tpl = cut(html, '<style id="nekoyashiki-css">', '<div class="entry-content');
  const page = html.slice(tpl.end);
  const bodyStart = page.indexOf('>') + 1; // entry-content の開始タグの後ろ
  // 2) ヘッダーとスマホのメニュー（<main> の手前まで）
  const mainAt = page.indexOf('<main id="main">');
  const mainEnd = page.indexOf('</main>');
  if (mainAt < 0 || mainEnd < 0) throw new Error('<main> が見つかりません');
  let before = page.slice(bodyStart, mainAt);
  // 3) 「まずは、お話から。」の相談の帯
  const main = page.slice(mainAt, mainEnd);
  const ctaAt = main.lastIndexOf('<section class="cta-band">');
  if (ctaAt < 0) throw new Error('相談の帯（cta-band）が見つかりません');
  const cta = main.slice(ctaAt);
  // 4) フッターと、その後ろのメニュー用の動き（WordPress 本体のスクリプトの手前まで）
  const tailEnd = page.indexOf('<script type="speculationrules"');
  const after = page.slice(mainEnd + '</main>'.length, page.lastIndexOf('</div></div>', tailEnd < 0 ? undefined : tailEnd));

  // 取り出し元のページ（実績）の「今いるページ」の印は外す
  before = before.replace(/\saria-current="page"/g, '');
  for (const [name, s] of [['template', tpl.text], ['before', before], ['cta', cta], ['after', after]]) {
    if (s.length < 200) throw new Error(`${name} が短すぎます（${s.length}文字）`);
  }
  if (!before.includes('class="site-header"') || !after.includes('class="site-footer')) throw new Error('ヘッダーかフッターが見つかりません');
  return { template: tpl.text, before, cta, after };
}

try {
  const parts = extract(fetchHtml(SOURCE));
  if (check) {
    console.log('取り出せました:', Object.entries(parts).map(([k, v]) => `${k} ${v.length}文字`).join(' / '));
  } else {
    mkdirSync(OUT, { recursive: true });
    for (const [k, v] of Object.entries(parts)) writeFileSync(`${OUT}${k}.html`, v);
    writeFileSync(`${OUT}SOURCE.txt`, `${SOURCE}\n${new Date().toISOString()}\n`);
    console.log(`保存しました（${SOURCE} から）`);
  }
} catch (e) {
  console.warn(`公開中のサイトから取り出せませんでした。保存済みの src/live/ を使います: ${e.message}`);
  if (check) process.exitCode = 1;
}
