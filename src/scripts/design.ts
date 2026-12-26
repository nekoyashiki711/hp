// デザインのページ（/design/）の動き
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ───── 読み込み中 → 表示 ───── */
const loading = document.querySelector<HTMLElement>('[data-loading]');
const started = performance.now();
const hideLoading = () => {
  const wait = reduce ? 0 : Math.max(0, 1400 - (performance.now() - started));
  setTimeout(() => {
    loading?.classList.add('-hide');
    document.querySelector('[data-sunlight]')?.classList.add('is-on');
    startReveal();
  }, wait);
};
if (document.readyState === 'complete') hideLoading();
else window.addEventListener('load', hideLoading, { once: true });

/* ───── スクロールで現れる ───── */
function startReveal() {
  const els = document.querySelectorAll<HTMLElement>('.anim');
  // 見出しの文字を順に（1字ごとに少しずつ遅らせる）
  document.querySelectorAll<HTMLElement>('.anim.-split').forEach((wrap) => {
    wrap.querySelectorAll<HTMLElement>('.split > span').forEach((s, i) => (s.style.transitionDelay = `${i * 0.04}s`));
  });
  if (!('IntersectionObserver' in window)) {
    els.forEach((e) => e.classList.add('is-act'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-act');
          io.unobserve(en.target);
        }
      });
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  els.forEach((e) => io.observe(e));
}

// リンク文字の入れ替わりを1字ずつずらす
document.querySelectorAll<HTMLElement>('.roll').forEach((r) => {
  r.querySelectorAll<HTMLElement>('.roll__in').forEach((s, i) => s.style.setProperty('--i', String(i)));
});

/* ───── メニュー ───── */
const header = document.querySelector<HTMLElement>('[data-header]');
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
header?.querySelectorAll<HTMLElement>('.dz-drawer__list li').forEach((li, i) => li.style.setProperty('--i', String(i)));
const setMenu = (open: boolean) => {
  header?.classList.toggle('is-open', open);
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
};
toggle?.addEventListener('click', () => setMenu(!header?.classList.contains('is-open')));
header?.querySelector('[data-menu-close]')?.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

/* ───── 木漏れ日（葉の影がゆっくり揺れる） ─────
   ・CSS の blur() は使わず、ふちがぼやけた丸（放射グラデーション）を小さなキャンバスに描いて引き伸ばす
     （画面全体のぼかしを毎回かけ直すと、スクロール中のチラつき・カクつきの原因になるため）
   ・スマホのアドレスバーの伸び縮みで高さだけ変わっても描き直さない（消えて一瞬白くなるのを防ぐ）
   ・葉の位置は画面に対する割合で持つので、幅が変わっても模様が飛ばない */
const canvas = document.querySelector<HTMLCanvasElement>('[data-sunlight]');
if (canvas) {
  const ctx = canvas.getContext('2d')!;
  const SCALE = 0.125;
  type Leaf = { x: number; y: number; r: number; a: number; sx: number; sy: number; ph: number; sp: number };
  const seed = (n: number) => {
    const x = Math.sin(n * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  };
  // 位置と大きさは 0〜1 の割合（r は長い辺に対する割合）
  const leaves: Leaf[] = [];
  for (let c = 0; c < 16; c++) {
    const cx = seed(c + 1) * 1.2 - 0.1;
    const cy = seed(c + 50) * 1.2 - 0.1;
    const n = 5 + Math.floor(seed(c + 99) * 6);
    for (let i = 0; i < n; i++) {
      const k = c * 20 + i;
      leaves.push({
        x: cx + (seed(k + 200) - 0.5) * 0.22,
        y: cy + (seed(k + 300) - 0.5) * 0.22,
        r: 0.05 + seed(k + 400) * 0.07,
        a: seed(k + 500) * Math.PI,
        sx: 0.6 + seed(k + 600) * 0.6,
        sy: 0.35 + seed(k + 700) * 0.4,
        ph: seed(k + 800) * Math.PI * 2,
        sp: 0.25 + seed(k + 900) * 0.35,
      });
    }
  }
  let w = 0;
  let h = 0;
  let sprite: HTMLCanvasElement | null = null;
  // ふちのぼやけた丸を1つだけ作っておき、それを回転・伸縮して貼る
  const makeSprite = () => {
    const S = 64;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grad.addColorStop(0, 'rgba(80,80,80,0.16)');
    grad.addColorStop(0.55, 'rgba(80,80,80,0.12)');
    grad.addColorStop(1, 'rgba(80,80,80,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    sprite = c;
  };
  const draw = (t: number) => {
    const s = t / 1000;
    const L = Math.max(w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    for (const l of leaves) {
      const r = l.r * L * 1.35; // ぼかしで広がっていた分、少し大きめに
      const dx = Math.sin(s * l.sp + l.ph) * l.r * L * 0.18 + Math.sin(s * 0.13) * w * 0.01;
      const dy = Math.cos(s * l.sp * 0.8 + l.ph) * l.r * L * 0.12;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(l.x * w + dx, l.y * h + dy);
      ctx.rotate(l.a + Math.sin(s * l.sp * 0.6 + l.ph) * 0.25);
      ctx.scale(l.sx, l.sy);
      ctx.drawImage(sprite!, -r, -r, r * 2, r * 2);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };
  let lastW = -1;
  const resize = () => {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    // 高さは「アドレスバーが縮んだ時の最大」で取り、伸び縮みでは作り直さない
    const vh = Math.max(window.innerHeight, document.documentElement.clientHeight, screen.height || 0);
    if (vw === lastW && canvas.height >= Math.ceil(vh * SCALE)) return;
    lastW = vw;
    w = canvas.width = Math.ceil(vw * SCALE);
    h = canvas.height = Math.ceil(vh * SCALE);
    draw(performance.now()); // サイズを変えると中身が消えるので、すぐ描き直す
  };
  makeSprite();
  resize();
  window.addEventListener('resize', resize);
  if (!reduce) {
    let last = 0;
    // 見えていないタブでは requestAnimationFrame 自体が止まるので、そのまま回し続ける
    const loop = (t: number) => {
      if (t - last > 50) {
        last = t;
        draw(t);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

/* ───── 「デザインできるもの」の進み具合の線 ───── */
const worksList = document.querySelector<HTMLElement>('[data-works-list]');
const worksBar = document.querySelector<HTMLElement>('[data-works-bar]');
if (worksList && worksBar) {
  const update = () => {
    const r = worksList.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (240 - r.top) / Math.max(1, r.height - window.innerHeight * 0.5)));
    worksBar.style.height = `${(p * 100).toFixed(2)}%`;
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ───── ギャラリー：ゆっくり流れ続け、ドラッグでも動かせる ───── */
const gallery = document.querySelector<HTMLElement>('[data-gallery]');
const track = document.querySelector<HTMLElement>('[data-gallery-track]');
const follow = document.querySelector<HTMLElement>('[data-follow]');
if (gallery && track) {
  // 端が途切れないよう、同じ並びを複製してつなぐ
  const originals = Array.from(track.children) as HTMLElement[];
  for (let k = 0; k < 2; k++) originals.forEach((el) => {
    const c = el.cloneNode(true) as HTMLElement;
    c.setAttribute('aria-hidden', 'true');
    track.appendChild(c);
  });
  let loopW = 0;
  const measure = () => {
    loopW = (track.children[originals.length] as HTMLElement).offsetLeft - (track.children[0] as HTMLElement).offsetLeft;
  };
  // 横のパララックス用に、各写真の位置と幅を先に測っておく
  // （毎フレーム getBoundingClientRect で測ると、そのたびに再計算が走ってカクつくため）
  const imgs = Array.from(track.querySelectorAll<HTMLImageElement>('img'));
  let boxes: { img: HTMLImageElement; left: number; width: number }[] = [];
  let baseLeft = 0;
  const measureAll = () => {
    measure();
    const prev = track.style.transform;
    track.style.transform = 'none';
    baseLeft = track.getBoundingClientRect().left;
    boxes = imgs.map((img) => {
      const r = img.parentElement!.getBoundingClientRect();
      return { img, left: r.left - baseLeft, width: r.width };
    });
    track.style.transform = prev;
  };
  measureAll();
  window.addEventListener('resize', measureAll);
  window.addEventListener('load', measureAll);

  let x = -loopW * 0.25;
  let v = 0;
  let down = false;
  let lastX = 0;
  let visible = true;
  const AUTO = reduce ? 0 : 0.35; // 1フレームあたりの自動の流れ（px）
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(gallery);

  const tick = () => {
    if (visible) {
      if (!down) {
        v *= 0.94;
        x -= AUTO + -v;
      }
      if (x <= -loopW * 2) x += loopW;
      if (x > -loopW * 0.01) x -= loopW;
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      // 横方向のパララックス
      const vw = window.innerWidth;
      for (const b of boxes) {
        const left = baseLeft + b.left + x;
        if (left + b.width < -50 || left > vw + 50) continue;
        const c = (left + b.width / 2) / vw - 0.5;
        b.img.style.transform = `translate3d(${(-c * b.width * 0.16).toFixed(2)}px,0,0)`;
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  gallery.addEventListener('pointerdown', (e) => {
    down = true;
    lastX = e.clientX;
    v = 0;
    gallery.classList.add('is-down');
    follow?.classList.add('is-down');
    gallery.setPointerCapture(e.pointerId);
  });
  gallery.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    x += dx;
    v = v * 0.5 + dx * 0.5;
  });
  const up = () => {
    down = false;
    gallery.classList.remove('is-down');
    follow?.classList.remove('is-down');
  };
  gallery.addEventListener('pointerup', up);
  gallery.addEventListener('pointercancel', up);

  // マウスについてくる「drag」の丸
  if (follow && finePointer) {
    let fx = 0, fy = 0, tx = 0, ty = 0;
    let raf = 0;
    const move = () => {
      fx += (tx - fx) * 0.18;
      fy += (ty - fy) * 0.18;
      follow.style.transform = `translate3d(${fx}px,${fy}px,0)`;
      raf = follow.classList.contains('is-act') || Math.abs(tx - fx) > 0.5 ? requestAnimationFrame(move) : 0;
    };
    gallery.addEventListener('pointerenter', (e) => {
      tx = fx = e.clientX;
      ty = fy = e.clientY;
      follow.classList.add('is-act');
      if (!raf) raf = requestAnimationFrame(move);
    });
    gallery.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
    });
    gallery.addEventListener('pointerleave', () => follow.classList.remove('is-act'));
  }
}

/* ───── フッターが見えたら右下のロゴとメニューを隠す（フッターに同じものがあるため） ───── */
const footer = document.querySelector('.dz-footer');
if (footer) {
  new IntersectionObserver(([en]) => document.body.classList.toggle('is-footer', en.isIntersecting), { rootMargin: '0px 0px -60% 0px' }).observe(footer);
}

/* ───── 固定の写真（窓から見える写真・フッターの背景）は、窓が近づいた時だけ描く ───── */
document.querySelectorAll<HTMLElement>('[data-fixed-window]').forEach((img) => {
  const win = img.parentElement!;
  if (!('IntersectionObserver' in window)) return;
  new IntersectionObserver(([en]) => img.classList.toggle('is-away', !en.isIntersecting), { rootMargin: '50% 0px 50% 0px' }).observe(win);
});

/* ───── スマホ：下へスクロール中はロゴとメニューを隠す（上へ戻すと出す） ───── */
{
  let lastY = window.scrollY;
  let ticking = false;
  const sp = window.matchMedia('(max-width: 767px)');
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const d = y - lastY;
    if (Math.abs(d) < 6) return;
    const down = sp.matches && d > 0 && y > window.innerHeight * 0.5 && !header?.classList.contains('is-open');
    document.body.classList.toggle('is-scroll-down', down);
    lastY = y;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
}
