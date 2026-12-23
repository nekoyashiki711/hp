// デザインページ（/design/）の仮画像を public/assets/design/ に書き出す
// 保護猫の活動写真が届くまでの代替です。同じファイル名で写真を上書きすれば差し替わります。
// 使い方: node scripts/make-design-placeholders.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const out = path.join(__dirname, '..', 'public', 'assets', 'design');
fs.mkdirSync(out, { recursive: true });

// 猫のかたち（ロゴの猫と同じ線から起こした塗りのシルエット）
const CAT = {
  sit: { vb: '0 0 64 64', d: 'M19.5 19.6Q32 12 44.5 19.6L49.5 15.5L50.2 24.5C52.8 29 54 34.5 54 40.5C54 51 44.5 57.5 32 57.5C19.5 57.5 10 51 10 40.5C10 34.5 11.2 29 13.8 24.5L14.5 15.5Z', tail: 'M51 52.5C56.5 53 59 57 57 61' },
  loaf: { vb: '0 0 100 60', d: 'M12 52C10 40 14 31 22 27L20 15L30 22C33 21 37 21 40 22L48 14L48 27C58 26 74 27 84 33C92 38 94 46 90 52Z', tail: 'M90 52C96 52 98 46 94 43' },
  curl: { vb: '20 30 120 70', d: 'M30 74C30 52 52 40 80 40C108 40 130 52 130 72C130 86 112 92 80 92C50 92 30 88 30 74Z M34 66L32 52L42 58C46 56 52 56 56 58L64 52L64 64C67 68 67 74 64 78C60 83 54 85 48 85C42 85 37 83 34 78C31 74 31 69 34 66Z', tail: 'M128 76C126 88 104 92 84 90' },
  walk: { vb: '20 25 125 75', d: 'M44 64C44 54 58 50 80 50C102 50 118 54 118 64C118 74 104 78 80 78C58 78 44 74 44 64Z M112 46L111 32L119 39C122 38.5 126 38.5 129 39L137 32L136 46C139 50 139 56 136 60C133 64 129 66 124 66C119 66 115 64 112 60C109 56 109 50 112 46Z', legs: 'M58 72L54 94M68 74L70 94M100 74L98 94M110 72L114 94', tail: 'M44 62C32 58 26 46 32 34' },
  peek: { vb: '0 14 64 28', d: 'M14 40C14 34 15.5 30 18 27.5L16 20L23.5 24C26 23.2 29 23 32 23C35 23 38 23.2 40.5 24L48 20L46 27.5C48.5 30 50 34 50 40Z' },
};
const cat = (c) => {
  const s = CAT[c.type];
  const sw = c.type === 'walk' || c.type === 'curl' ? 7 : 4;
  return `<svg viewBox="${s.vb}" style="position:absolute;left:${c.x}%;top:${c.y}%;width:${c.w}%;overflow:visible;filter:blur(${c.blur ?? 0.6}px) drop-shadow(0 ${c.w / 4}px ${c.w / 2}px rgba(40,30,20,.25))${c.flip ? ';transform:scaleX(-1)' : ''}">
    <g fill="${c.color}" stroke="${c.color}" stroke-linecap="round" stroke-linejoin="round">
      <path d="${s.d}" stroke-width="1"/>${s.tail ? `<path d="${s.tail}" fill="none" stroke-width="${sw}"/>` : ''}${s.legs ? `<path d="${s.legs}" fill="none" stroke-width="${sw}"/>` : ''}
    </g>${c.patch ? `<path d="${s.d}" fill="${c.patch}" style="clip-path:inset(0 55% 40% 0)"/>` : ''}</svg>`;
};

// 1枚ずつの場面。bg=背景、floor=床、light=木漏れ日や窓の光、props=小物
const scenes = [
  { name: 'eyecatch', w: 2400, h: 1100, bg: 'linear-gradient(180deg,#e9dccb 0%,#d9c4a8 58%,#b99a78 58.2%,#a98764 100%)',
    light: [[62, -10, 30, 90, 'rgba(255,248,230,.75)', 50], [8, 20, 18, 40, 'rgba(255,255,255,.35)', 80]],
    props: [['window', 58, 6, 34, 48], ['blanket', 24, 64, 40, 20, '#cfd8d2'], ['bowl', 70, 74, 8, '#f3efe8']],
    cats: [{ type: 'sit', x: 34, y: 34, w: 16, color: '#3b3430' }, { type: 'loaf', x: 52, y: 60, w: 13, color: '#c98f52', patch: '#f3e6d4' }] },
  { name: 'work-01', w: 1200, h: 720, bg: 'linear-gradient(170deg,#dfe9e4,#b9cfc5)', light: [[55, 10, 40, 60, 'rgba(255,255,255,.6)', 60]],
    props: [['card', 18, 22, 34, 44, '#fbfaf7'], ['card', 44, 40, 34, 44, '#f4efe6']], cats: [{ type: 'peek', x: 60, y: 28, w: 22, color: '#2f2a28' }] },
  { name: 'work-02', w: 1200, h: 720, bg: 'linear-gradient(180deg,#a9c9dd 0%,#d7e6ee 55%,#e9e4da 55.2%,#d6cdbd 100%)', light: [[10, 5, 50, 40, 'rgba(255,255,255,.55)', 70]],
    props: [['poster', 60, 14, 24, 64, '#fffdf7']], cats: [{ type: 'sit', x: 22, y: 30, w: 24, color: '#e8e2d8', patch: '#d49b62' }] },
  { name: 'work-03', w: 1200, h: 720, bg: 'linear-gradient(160deg,#e6dfd6,#c9b8a6)', light: [[40, 0, 30, 100, 'rgba(255,250,235,.55)', 60]],
    props: [['laptop', 46, 26, 40, 50]], cats: [{ type: 'loaf', x: 10, y: 52, w: 34, color: '#4a4440' }] },
  { name: 'work-04', w: 1200, h: 720, bg: 'linear-gradient(180deg,#f1ece4,#ddd2c2)', light: [[0, 0, 60, 60, 'rgba(255,255,255,.6)', 80]],
    props: [['paper', 14, 20, 30, 58, '#fffefb'], ['paper', 30, 26, 30, 58, '#f8f6f0']], cats: [{ type: 'curl', x: 56, y: 42, w: 34, color: '#b77a45', patch: '#f2e2cc' }] },
  { name: 'work-05', w: 1200, h: 720, bg: 'linear-gradient(180deg,#bcd6c0 0%,#d9e7d6 60%,#8faa84 60.2%,#6f8f66 100%)', light: [[20, -10, 60, 70, 'rgba(255,255,240,.55)', 70]],
    props: [['sign', 54, 18, 34, 40, '#f6f2ea']], cats: [{ type: 'walk', x: 8, y: 48, w: 36, color: '#2e2b29' }] },
  { name: 'gallery-01', w: 540, h: 630, bg: 'linear-gradient(170deg,#efe5d8,#d7c1a4)', light: [[30, 0, 50, 70, 'rgba(255,250,235,.7)', 60]],
    props: [['hand', 52, 30, 40, 22]], cats: [{ type: 'sit', x: 18, y: 36, w: 52, color: '#3a3532' }] },
  { name: 'gallery-02', w: 360, h: 240, bg: 'linear-gradient(180deg,#d8e4ea,#b4c8d2)', light: [], props: [['bowl', 52, 62, 30, '#ffffff']], cats: [{ type: 'peek', x: 16, y: 40, w: 46, color: '#c88b4f' }] },
  { name: 'gallery-03', w: 600, h: 420, bg: 'linear-gradient(180deg,#e7e1d4 0%,#e7e1d4 62%,#c4a982 62.2%,#a88b63 100%)', light: [[50, 0, 40, 80, 'rgba(255,255,255,.5)', 50]],
    props: [['carrier', 46, 22, 40, 58]], cats: [{ type: 'loaf', x: 8, y: 52, w: 38, color: '#e9e3da', patch: '#3a3532' }] },
  { name: 'gallery-04', w: 360, h: 520, bg: 'linear-gradient(180deg,#f2d36b,#f6e7a8 60%,#a7c48a 60.2%,#86a86b)', light: [], props: [], cats: [{ type: 'sit', x: 20, y: 40, w: 60, color: '#d9a066', patch: '#fff4e3' }] },
  { name: 'gallery-05', w: 540, h: 620, bg: 'linear-gradient(180deg,#b9d6d2,#e4eee8 55%,#c9b18d 55.2%,#ad9470)', light: [[0, 0, 100, 50, 'rgba(255,255,255,.4)', 60]],
    props: [['hand', 8, 52, 44, 18]], cats: [{ type: 'walk', x: 36, y: 46, w: 58, color: '#4b4541', flip: true }] },
  { name: 'gallery-06', w: 480, h: 360, bg: 'linear-gradient(160deg,#ede8e1,#cfc4b6)', light: [[40, 0, 50, 100, 'rgba(255,255,255,.5)', 60]],
    props: [['blanket', 4, 56, 92, 40, '#d6c3c9']], cats: [{ type: 'curl', x: 18, y: 34, w: 62, color: '#8a8580' }] },
  { name: 'gallery-07', w: 360, h: 450, bg: 'linear-gradient(180deg,#d4e3d0,#9fbf98)', light: [[20, 0, 60, 60, 'rgba(255,255,230,.5)', 50]],
    props: [], cats: [{ type: 'sit', x: 10, y: 38, w: 44, color: '#2d2a28' }, { type: 'sit', x: 50, y: 50, w: 34, color: '#e3c49c' }] },
  { name: 'gallery-08', w: 600, h: 400, bg: 'linear-gradient(180deg,#e9edf0,#c9d3da)', light: [[10, 0, 40, 100, 'rgba(255,255,255,.6)', 50]],
    props: [['window', 56, 8, 36, 60]], cats: [{ type: 'loaf', x: 14, y: 46, w: 40, color: '#b6763f', patch: '#f4e5cf' }] },
  { name: 'news-01', w: 960, h: 600, bg: 'linear-gradient(170deg,#eef0ea,#d2dad0)', light: [[50, 0, 40, 100, 'rgba(255,255,255,.6)', 60]],
    props: [['poster', 52, 14, 30, 72, '#fffdf8']], cats: [{ type: 'sit', x: 16, y: 34, w: 28, color: '#3a3532' }] },
  { name: 'news-02', w: 960, h: 600, bg: 'linear-gradient(180deg,#cfe2ea,#eef3f2 50%,#b8cf9e 50.2%,#8fae7a)', light: [], props: [], cats: [{ type: 'walk', x: 24, y: 40, w: 50, color: '#e6dfd5', patch: '#555' }] },
  { name: 'cta-01', w: 400, h: 580, bg: 'linear-gradient(180deg,#a8c6a0,#d9e6d3 55%,#c2a57f 55.2%,#a5875f)', light: [[0, 0, 100, 40, 'rgba(255,255,240,.5)', 50]],
    props: [['hand', 30, 30, 60, 16]], cats: [{ type: 'sit', x: 14, y: 44, w: 70, color: '#433d39' }] },
  { name: 'cta-02', w: 400, h: 500, bg: 'linear-gradient(170deg,#e9dccb,#c7ab88)', light: [[30, 0, 50, 100, 'rgba(255,248,230,.6)', 60]],
    props: [['blanket', 0, 60, 100, 40, '#dfe5e8']], cats: [{ type: 'curl', x: 10, y: 40, w: 80, color: '#c98f52', patch: '#f6ead8' }] },
];

const prop = ([kind, x, y, w, h, color]) => {
  const box = `position:absolute;left:${x}%;top:${y}%;width:${w}%;`;
  switch (kind) {
    case 'window': return `<div style="${box}height:${h}%;background:linear-gradient(160deg,rgba(255,255,255,.95),rgba(235,245,250,.75));border:1.2vw solid rgba(150,120,90,.55);box-shadow:0 0 6vw rgba(255,250,230,.9);filter:blur(2px)"></div>`;
    case 'blanket': return `<div style="${box}height:${h}%;background:${color};border-radius:40% 45% 20% 25%;filter:blur(3px);box-shadow:inset 0 -2vw 4vw rgba(0,0,0,.08)"></div>`;
    case 'bowl': return `<div style="${box}aspect-ratio:2.4;background:${color};border-radius:10% 10% 50% 50%;filter:blur(1px);box-shadow:0 1vw 2vw rgba(0,0,0,.15)"></div>`;
    case 'card': return `<div style="${box}aspect-ratio:1.65;background:${color};border-radius:1.2%;filter:blur(.8px);box-shadow:0 1.6vw 3vw rgba(0,0,0,.14);transform:rotate(${x > 30 ? -6 : 4}deg)"></div>`;
    case 'poster': return `<div style="${box}height:${h}%;background:${color};filter:blur(.8px);box-shadow:0 1.6vw 3vw rgba(0,0,0,.14);padding:6% 5%;box-sizing:border-box"><div style="height:46%;background:linear-gradient(160deg,#cfe3da,#9cc5b2);border-radius:2px"></div><div style="margin-top:10%;height:4%;width:70%;background:#c9c3b8"></div><div style="margin-top:5%;height:3%;width:50%;background:#ddd7cc"></div></div>`;
    case 'laptop': return `<div style="${box}height:${h}%;filter:blur(.8px)"><div style="height:80%;background:#2f2c2a;border-radius:3% 3% 0 0;padding:3%;box-sizing:border-box"><div style="height:100%;background:linear-gradient(180deg,#f5f3ee 0 30%,#cfe3da 30% 70%,#f5f3ee 70%)"></div></div><div style="height:6%;background:#c9c6c0;border-radius:0 0 30% 30%;margin:0 -6%"></div></div>`;
    case 'paper': return `<div style="${box}height:${h}%;background:${color};filter:blur(.8px);box-shadow:0 1.6vw 3vw rgba(0,0,0,.12);transform:rotate(${x > 20 ? 5 : -3}deg)"></div>`;
    case 'sign': return `<div style="${box}height:${h}%;background:${color};border-radius:2%;filter:blur(1px);box-shadow:0 1.6vw 3vw rgba(0,0,0,.18);border-bottom:1vw solid #8a7a66"></div><div style="position:absolute;left:${x + w / 2 - 1}%;top:${y + h}%;width:2%;height:${100 - y - h}%;background:#7d6d5a;filter:blur(1px)"></div>`;
    case 'carrier': return `<div style="${box}height:${h}%;background:#e8e4dc;border-radius:18% 18% 6% 6%;filter:blur(1px);box-shadow:0 1.6vw 3vw rgba(0,0,0,.18)"><div style="position:absolute;left:16%;right:16%;top:24%;bottom:14%;border-radius:12%;background:repeating-linear-gradient(90deg,#5b5550 0 3%,transparent 3% 12%),#3b3632"></div></div>`;
    case 'hand': return `<div style="${box}height:${h}%;background:linear-gradient(180deg,#f0cdb2,#e1b394);border-radius:50% 45% 40% 50%;filter:blur(2px);transform:rotate(-12deg)"></div>`;
    default: return '';
  }
};

const html = (s) => `<!doctype html><html><head><style>
html,body{margin:0}
.ph{position:relative;width:${s.w}px;height:${s.h}px;overflow:hidden;background:${s.bg};font-family:sans-serif}
.light{position:absolute;mix-blend-mode:screen}
.grain{position:absolute;inset:0;opacity:.16;mix-blend-mode:multiply}
.tag{position:absolute;left:${Math.max(12, s.w * 0.02)}px;bottom:${Math.max(10, s.w * 0.016)}px;font-size:${Math.max(11, Math.round(s.w * 0.012))}px;letter-spacing:.12em;color:rgba(40,35,30,.55);background:rgba(255,255,255,.55);padding:.35em .7em;border-radius:99px}
</style></head><body><div class="ph">
${s.light.map(([x, y, w, h, c, b]) => `<div class="light" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;background:radial-gradient(closest-side,${c},transparent);filter:blur(${b}px)"></div>`).join('')}
${s.props.map(prop).join('')}
${s.cats.map(cat).join('')}
<svg class="grain" width="100%" height="100%"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 .9 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>
<div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(60,45,30,.18))"></div>
<span class="tag">仮画像｜保護猫の写真に差し替え</span>
</div></body></html>`;

// 足もとの背景（霧の山並み）。ページ最下部に固定で敷きます。
const footer = `<!doctype html><html><head><style>html,body{margin:0}
.f{position:relative;width:2400px;height:1500px;overflow:hidden;background:linear-gradient(180deg,#f7f9f8 0%,#eef3f1 40%,#d9e6e0 100%)}
.r{position:absolute;left:-10%;width:120%;border-radius:50% 50% 0 0}
.fog{position:absolute;left:-10%;width:120%;background:radial-gradient(ellipse at center,rgba(255,255,255,.95),rgba(255,255,255,0) 70%);filter:blur(30px)}
.tag{position:absolute;right:30px;bottom:24px;font:22px sans-serif;letter-spacing:.12em;color:rgba(255,255,255,.75)}
</style></head><body><div class="f">
<svg viewBox="0 0 2400 1500" width="2400" height="1500" style="position:absolute;inset:0" preserveAspectRatio="none">
<defs><filter id="b1"><feGaussianBlur stdDeviation="8"/></filter><filter id="b2"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<path d="M0 900 C400 760 700 820 1000 700 S1700 520 2400 620 V1500 H0Z" fill="#9fbfb0" filter="url(#b1)" opacity=".55"/>
<path d="M0 1050 C500 980 800 900 1200 860 S1900 760 2400 820 V1500 H0Z" fill="#5f8f76" filter="url(#b2)" opacity=".8"/>
<path d="M-50 1500 L-50 1180 C400 1120 900 1000 1400 960 S2100 930 2450 1010 L2450 1500Z" fill="#2f5e48"/>
<path d="M-50 1500 L-50 1300 C500 1240 1100 1160 1700 1150 S2300 1190 2450 1230 L2450 1500Z" fill="#244b3a"/>
</svg>
<div class="fog" style="top:640px;height:380px;opacity:.9"></div>
<div class="fog" style="top:880px;height:300px;left:20%;width:80%;opacity:.7"></div>
<div class="fog" style="top:1040px;height:260px;left:-30%;width:90%;opacity:.6"></div>
<span class="tag">仮画像</span></div></body></html>`;

(async () => {
  const browser = await chromium.launch();
  for (const s of scenes) {
    const page = await browser.newPage({ viewport: { width: s.w, height: s.h } });
    await page.setContent(html(s));
    await page.screenshot({ path: path.join(out, `${s.name}.jpg`), type: 'jpeg', quality: 78 });
    await page.close();
  }
  const page = await browser.newPage({ viewport: { width: 2400, height: 1500 } });
  await page.setContent(footer);
  await page.screenshot({ path: path.join(out, 'footer.jpg'), type: 'jpeg', quality: 78 });
  await browser.close();
  console.log('wrote', scenes.length + 1, 'images to', out);
})();
