# nekoyashiki 公式サイト

宮城県仙台市の nekoyashiki（ねこやしき）の公式サイトです。静的サイトジェネレーター [Astro](https://astro.build/) で作っています。

- デザインの元データ：`design/`（Claude Design の `.dc.html` と制作指示書 `HANDOFF.md`）
- 画像：`public/assets/`（ロゴ・背景の猫）、`public/og.png`（SNSで共有したときの画像）

## ページ

| ページ | URL | ファイル |
|---|---|---|
| トップ | `/` | `src/pages/index.astro` |
| 事業者様 | `/business/` | `src/pages/business.astro` |
| 個人様 | `/personal/` | `src/pages/personal.astro` |
| できること・料金 | `/services/` | `src/pages/services.astro` |
| 実績 | `/works/` | `src/pages/works.astro` |
| わたしたち | `/about/` | `src/pages/about.astro` |
| お問い合わせ | `/contact/` | `src/pages/contact.astro` |
| コラム（ブログ） | `/blog/` | `src/pages/blog/`・記事は `src/content/blog/` |
| プライバシーポリシー | `/privacy/` | `src/pages/privacy.astro` |
| 送信完了 | `/contact/thanks/` | `src/pages/contact/thanks.astro`（noindex） |
| 採用情報（非公開） | `/recruit/` | `src/pages/recruit.astro` |

採用情報は `noindex` で、どのページからもリンクしておらず、サイトマップにも載せていません。

## よく変える設定（`src/config/site.ts`）

| 項目 | 説明 |
|---|---|
| `LINE_URL` | 公式LINEの友だち追加URL。空のあいだは「LINEで相談」ボタンが「フォーム」「電話」のボタンになります。URLを入れると全ページのボタンがLINEに切り替わります。 |
| `FORM_ENDPOINT` | お問い合わせフォームの送信先（Formspree などのURL）。空のあいだは、送信ボタンでメールアプリが開き、入力内容が本文に入ります。 |
| `LINKS.instagram` | Instagram のURL。空のあいだはフッターに表示しません。 |
| `SITE` | 屋号・代表・住所・電話・メール・営業時間など。 |

## 開発

```sh
npm install
npm run dev      # http://localhost:4321 で確認
npm run build    # dist/ に書き出し
npm run preview  # 書き出したサイトを確認
```

ファビコンPNGとOGP画像を作り直すときは `node scripts/make-images.cjs`（Playwright が必要）。

## 公開

`npm run build` で `dist/` にできたファイルを、そのまま静的ホスティングに置けば動きます。
Cloudflare Pages / Netlify / Vercel の場合は、このリポジトリをつなぎ、ビルドコマンド `npm run build`、公開フォルダ `dist` を指定します。

## 背景の猫

`src/components/Cat.astro`（配置）、`src/styles/global.css` の「背景の猫」（動き）、`src/scripts/cats.ts`（CSS のスクロール連動アニメーションに対応していないブラウザ向けの代替）。
`prefers-reduced-motion: reduce` のときは動かず、定位置に止まります。

## 差し替え待ち

- 写真：`Dummy` コンポーネントの枠（薄いグレー）。写真が届いたら `<img>` に置き換えます。
- 採用情報の【】の項目。
- 公式LINEのURL、Instagram のURL。

## エックスサーバーへの公開

公開先はエックスサーバーの `nekoyashiki.life`（`/nekoyashiki.life/public_html/`）です。

- **自動**：`main` に取り込むと GitHub Actions（`.github/workflows/deploy.yml`）が書き出して FTP でアップロードします。最初に、リポジトリの Settings → Secrets and variables → Actions に `FTP_SERVER`（例 `sv12345.xserver.jp`）、`FTP_USERNAME`、`FTP_PASSWORD` を登録してください。
- **手動**：`npm run build` でできた `dist/` の中身を、ファイルマネージャーで `public_html` にアップロードします（`.htaccess` も含めます）。

`public/.htaccess` で http・www を `https://nekoyashiki.life` に転送しています。サーバーパネルで無料SSLを有効にしてから公開してください。

## コラム（ブログ）の書き方

1. `src/content/blog/_template.md` をコピーし、ファイル名を英数字とハイフンにします（例 `dx-nippo.md` → `https://nekoyashiki.life/blog/dx-nippo/`）。
2. 先頭の `title`・`description`・`date`・`category` を書き、本文を Markdown で書きます。
3. 公開するときは `draft: false` にして `main` に入れると、自動で公開されます（`.github/workflows/deploy-blog.yml`）。一覧・コラムのサイトマップ（`/blog/sitemap.xml`）・RSS（`/blog/rss.xml`）にも自動で載ります。

`draft: true` の記事は `npm run dev` のときだけ表示され、本番には出ません。

### 見た目と公開のしくみ

いまの nekoyashiki.life は WordPress で、コラム（`/blog/`）だけをこのリポジトリから書き出して、同じサーバーの `blog/` フォルダに置いています（WordPress のファイルには触りません）。

- 見た目は公開中の WordPress と同じです。`node scripts/sync-live-shell.mjs` が公開中のページ（実績）から共通のスタイル・猫の動き・ヘッダー・メニュー・相談の帯・フッターを取り出して `src/live/` に保存し、`src/layouts/LiveShell.astro` がそれで記事ページを包みます。コラムだけの部分（記事カード・本文の見出しなど）は `src/styles/column.css`。
- 公開の手順では毎回この取り込みをしてからビルドするので、WordPress 側のデザインを変えたら、Actions 画面で「コラムのページだけを公開」を実行し直すだけでコラムも揃います。
- WordPress のメニューやフッターにコラムへのリンクを足すときは、WordPress 側で `/blog/` へのリンクを追加してください（次の公開でコラム側のメニューにも反映されます）。
- Google Search Console に `https://nekoyashiki.life/blog/sitemap.xml` を追加すると、記事が検索に載りやすくなります。

### カテゴリとアイキャッチ

カテゴリは「ねこのはなし」「地方のはなし」「趣味のはなし」「政治のはなし」「昔のはなし」「その他」の6つです（`src/config/blog.ts`）。記事には `category` を1つだけ書きます。カテゴリごとの一覧は `/blog/category/<slug>/`。

アイキャッチ（1200×630、SNSでシェアしたときの画像にもなります）は `node scripts/make-eyecatch.cjs` で作れます。スクリプトの `ITEMS` に1行足して実行し、記事の `image:` に `/blog/images/<slug>.png` を書いてください。写真に替えるときは同じファイル名で上書きします。仕事に関係する記事は `cta: true` にすると、記事の下に相談の帯が出ます。

広告料・紹介料をいただいた記事は `pr: true`（広告主名は `sponsor:`）を必ず付けてください。一覧と記事冒頭に「PR」表記が入ります。

## お問い合わせフォーム

送信は `public/contact.php`（エックスサーバーの PHP でメール送信）。届け先・差出人・自動返信の署名はファイル先頭の「設定」で変えられます。`npm run dev` では PHP が動かないので、送信の確認は本番サイトで行ってください。

## WordPress 側の基本設定（`wp/`）

公開中の nekoyashiki.life は WordPress です。固定ページの本文は WordPress の管理画面で編集し、次の2つだけをこのリポジトリで管理します。
`.github/workflows/deploy-wp-addons.yml` が、`wp/` を main に取り込んだときに、この2つとアイコン・共有画像だけをサーバーに送ります（WordPress のファイルは消しません。公開後にページが表示できなければ、プラグインを自動で取り外します）。

- `wp/mu-plugins/nekoyashiki-site.php`（`wp-content/mu-plugins/` に置くと自動で有効）
  - ページごとのタイトル・説明文・OGP、アイコン
  - キャッチフレーズの初期値（英語）の置き換え
  - コメントとピンバックの停止
  - 使っていないページの転送（`/privacy-policy/` → `/privacy/`、初期の投稿 → `/blog/`、投稿者ページ → `/`）
  - サイトマップの整理（投稿者・初期の投稿を外し、`/design/` を追加。robots.txt にコラムのサイトマップを追加）
  - フォームの送信先（本文の `data-endpoint=""` を `/nk-form.php` に差し替え、メールアプリを開かずに送信）
  - アクセス解析：ファイル先頭の `NKYS_GA4_ID` に GA4 の測定IDを入れると、計測と、電話・メール・予約・LINE・フォームのクリック、フォーム送信完了のイベントが記録されます
  - Search Console：`NKYS_GSC_VERIFICATION` に確認用の値を入れると、確認用タグを出力します
- `wp/root/nk-form.php`：フォームの送信処理（届け先 yukky@nekoyashiki.life、自動返信つき）
  - 迷惑な送信の対策：人に見えない欄（`_gotcha`）、ほかのサイトや送信元不明からの送信を拒否、同じ接続元からの連続送信の制限、
    ページを開いた時刻の署名つき札（`_nk_t`。3秒未満の送信は捨てる。合言葉は初回表示時に `wp-content/nk-form-secret.php` に自動作成）、
    日本語のない URL だけの宣伝は捨てる、ロシア語・URL の多さなど疑いのあるものは件名に【要確認・迷惑の疑い】を付けて事業者あてだけに届ける
  - 自動返信の悪用対策：入力された本文は載せない、疑いのある送信には送らない、同じ宛先へは30分に1通・全体で1日30通まで
- 載せているメールアドレスは、WordPress のページでは HTML 上で文字を数値の形に置き換えて、ロボットに読まれにくくしています（表示とリンクは同じ）
