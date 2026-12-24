<?php
/**
 * Plugin Name: nekoyashiki サイトの基本設定
 * Description: タイトル・説明文・OGP・アイコン、コメントの停止、不要ページの転送、サイトマップ、フォームの送信先、アクセス解析をまとめて設定します。リポジトリ nekoyashiki711/hp の wp/mu-plugins/ で管理しています（管理画面からは編集しません）。
 * Version: 1.0.0
 *
 * このファイルは wp-content/mu-plugins/ に置くと自動で有効になります（有効化の操作は不要）。
 * 止めたいときは、サーバーからこのファイルを削除してください。
 */

if (!defined('ABSPATH')) {
    exit;
}

// ===== 設定 =====

/** Google アナリティクス 4 の測定ID（G-XXXXXXXXXX）。空のあいだは何も出力しません。 */
const NKYS_GA4_ID = '';

/** Search Console の所有権確認用の値（<meta name="google-site-verification" content="ここ">）。空なら出力しません。 */
const NKYS_GSC_VERIFICATION = '';

/** フォームの送信先（公開フォルダの直下に置いた送信用ファイル）。 */
const NKYS_FORM_ENDPOINT = '/nk-form.php';

const NKYS_SITE_NAME = 'nekoyashiki（ねこやしき）';
const NKYS_TAGLINE   = '宮城の運送・建築のIT化、HP制作、デザイン、集客';
const NKYS_OG_IMAGE  = '/og.png';

/**
 * ページごとのタイトルと説明文。キーは固定ページのパス（先頭と末尾のスラッシュなし）。トップは ''。
 * 書いてあるのは、本人が確定させた事実だけです（料金は税込、2026-11-09 版）。
 */
function nkys_pages(): array {
    return [
        '' => [
            'title' => 'nekoyashiki（ねこやしき）｜宮城の運送・建築のIT化、HP制作、デザイン、集客',
            'desc'  => '宮城県の運送業・建築業を中心に、日報・点呼・配車・工程・請求のデジタル化、事務代行、HP制作、デザイン、集客を支援します。ご契約までのご相談は無料。個人様の引越し・草刈り・家まわりの困りごとにも対応します。',
        ],
        'business' => [
            'title' => '事業者様へ｜紙の仕事をスマホへ・HP・集客・車両広告',
            'desc'  => '紙とFAXの事務、人手不足、古いHP、本業以外の売上。宮城の運送・建築の事業者様の「いつもの面倒」を、いちばん手間のかかる一枚から一緒に軽くします。ご相談は無料です。',
        ],
        'personal' => [
            'title' => '個人様へ｜特急引越・家具家電の運搬・草刈り・家まわりの修理',
            'desc'  => '急な引越し、大きな家具の運搬、草刈り、コンセントなど家まわりの小さな修理まで。窓口は nekoyashiki、作業は地元の運送会社・菊田総業が担当します。お見積もりは無料、写真1枚からご相談いただけます。',
        ],
        'services' => [
            'title' => 'できることと料金の目安',
            'desc'  => '業務のIT・DX化、事務代行、HP制作・改修（550,000円〜）、デザイン、マーケティング支援（月額33,000円〜）、SNS運用支援（月額33,000円〜）、車両広告。料金は税込、ご契約までのご相談は無料です。',
        ],
        'works' => [
            'title' => '実績',
            'desc'  => '運送会社さまの車両約30台への広告掲載の決定、全国の地方創生プロジェクトの運営支援7年、仙台での大型街フェスの開催、地域メディア「防犯タイムス」の運営など、nekoyashiki のこれまでの歩みです。',
        ],
        'about' => [
            'title' => 'わたしたち',
            'desc'  => '運送・建築の現場と事務所、全国の地域づくりの現場を知る nekoyashiki（ねこやしき）について。名前の由来、経営・現場・事務の3つの視点、概要（仙台市青葉区、平日9:00〜19:00）をご紹介します。',
        ],
        'contact' => [
            'title' => 'お問い合わせ・無料相談',
            'desc'  => '「何から頼めば？」の段階でも大丈夫です。事業者様のご相談、個人様のご依頼、採用のお問い合わせを受け付けています。お電話は 080-2815-3758（平日 9:00〜19:00）。',
        ],
        'privacy' => [
            'title' => 'プライバシーポリシー',
            'desc'  => 'nekoyashiki（ねこやしき）の個人情報の取り扱いについて。',
        ],
        'truck-ad' => [
            'title' => '車両広告の掲載｜地域を走るトラックに広告を',
            'desc'  => '地域を走る運送会社のトラックに、御社の広告を掲載しませんか。広告のデザインから掲載まで、ひとつの窓口でお手伝いします。料金は台数・期間・サイズに合わせてお見積もりします。',
        ],
        'truck-ad/terms' => [
            'title' => '車両広告 掲載規約',
            'desc'  => 'nekoyashiki が取り次ぐ、運送会社の車両への広告掲載の規約です。',
        ],
    ];
}

/** いま表示している固定ページの設定。該当がなければ null。 */
function nkys_current(): ?array {
    static $cache = false;
    if ($cache !== false) {
        return $cache;
    }
    $cache = null;
    $pages = nkys_pages();
    if (is_front_page()) {
        $cache = $pages[''];
    } elseif (is_page()) {
        $id = get_queried_object_id();
        $path = $id ? trim((string) get_page_uri($id), '/') : '';
        if ($path !== '' && isset($pages[$path])) {
            $cache = $pages[$path];
        }
    }
    return $cache;
}

// ===== キャッチフレーズ（初期値のまま残っていた英語の一文を置き換える） =====
add_filter('option_blogdescription', function ($value) {
    $v = trim((string) $value);
    if ($v === '' || stripos($v, 'Excellence') !== false) {
        return NKYS_TAGLINE;
    }
    return $value;
});

// ===== タイトル =====
add_filter('pre_get_document_title', function ($title) {
    $c = nkys_current();
    if (!$c) {
        return $title;
    }
    if (is_front_page()) {
        return $c['title'];
    }
    return $c['title'] . '｜' . NKYS_SITE_NAME . ' 宮城県仙台市';
}, 20);

// ===== 説明文・OGP・アイコン・解析 =====
add_action('wp_head', function () {
    $c = nkys_current();
    $req = isset($GLOBALS['wp']) ? trim((string) $GLOBALS['wp']->request, '/') : '';
    $url = home_url($req === '' ? '/' : '/' . $req . '/');
    $img = home_url(NKYS_OG_IMAGE);

    echo "\n<!-- nekoyashiki サイトの基本設定 -->\n";
    if (NKYS_GSC_VERIFICATION !== '') {
        echo '<meta name="google-site-verification" content="' . esc_attr(NKYS_GSC_VERIFICATION) . "\">\n";
    }
    echo '<link rel="icon" href="' . esc_url(home_url('/favicon.svg')) . "\" type=\"image/svg+xml\">\n";
    echo '<link rel="icon" href="' . esc_url(home_url('/favicon-32.png')) . "\" sizes=\"32x32\" type=\"image/png\">\n";
    echo '<link rel="apple-touch-icon" href="' . esc_url(home_url('/apple-touch-icon.png')) . "\">\n";
    echo "<meta name=\"theme-color\" content=\"#058050\">\n";

    if ($c) {
        $title = is_front_page() ? $c['title'] : $c['title'] . '｜' . NKYS_SITE_NAME;
        echo '<meta name="description" content="' . esc_attr($c['desc']) . "\">\n";
        echo '<meta property="og:type" content="' . (is_front_page() ? 'website' : 'article') . "\">\n";
        echo '<meta property="og:site_name" content="' . esc_attr(NKYS_SITE_NAME) . "\">\n";
        echo '<meta property="og:locale" content="ja_JP">' . "\n";
        echo '<meta property="og:title" content="' . esc_attr($title) . "\">\n";
        echo '<meta property="og:description" content="' . esc_attr($c['desc']) . "\">\n";
        echo '<meta property="og:url" content="' . esc_url($url) . "\">\n";
        echo '<meta property="og:image" content="' . esc_url($img) . "\">\n";
        echo '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' . "\n";
        echo '<meta name="twitter:card" content="summary_large_image">' . "\n";
    }

    if (NKYS_GA4_ID !== '') {
        $id = esc_js(NKYS_GA4_ID);
        echo '<script async src="https://www.googletagmanager.com/gtag/js?id=' . esc_attr(NKYS_GA4_ID) . "\"></script>\n";
        echo "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','{$id}');</script>\n";
    }
}, 1);

// ===== 問い合わせにつながるクリックを、アクセス解析に記録する =====
// 電話・メール・オンライン相談の予約・LINE・フォームへのリンク・フォーム送信を、GA4 のイベントとして送ります。
add_action('wp_footer', function () {
    if (NKYS_GA4_ID === '') {
        return;
    }
    ?>
<script>
(function(){
  if (typeof gtag !== 'function') return;
  var kind = function(a){
    var h = a.getAttribute('href') || '';
    if (h.indexOf('tel:') === 0) return 'tel';
    if (h.indexOf('mailto:') === 0) return 'mail';
    if (h.indexOf('calendar.app.google') >= 0 || h.indexOf('calendar.google.com') >= 0) return 'booking';
    if (h.indexOf('lin.ee') >= 0 || h.indexOf('line.me') >= 0) return 'line';
    if (/^(https?:\/\/nekoyashiki\.life)?\/contact\/?(\?|#|$)/.test(h)) return 'contact_page';
    if (/^(https?:\/\/nekoyashiki\.life)?\/truck-ad\/?(\?|#|$)/.test(h)) return 'truck_ad_page';
    return '';
  };
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var k = kind(a);
    if (!k) return;
    var area = a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : a.closest('dialog') ? 'menu' : 'body';
    gtag('event', 'contact_click', { method: k, link_text: (a.textContent || '').trim().slice(0, 40), area: area, page_path: location.pathname });
  }, true);
  // フォームの送信完了（ページ内の完了メッセージが「送信しました」に変わったとき）
  document.querySelectorAll('form[data-endpoint]').forEach(function(form){
    var st = form.querySelector('.form__status');
    if (!st || !window.MutationObserver) return;
    var done = false;
    new MutationObserver(function(){
      if (!done && /送信しました/.test(st.textContent || '')) {
        done = true;
        var t = form.querySelector('input[name="種類"]:checked');
        gtag('event', 'generate_lead', { form: location.pathname, inquiry_type: t ? t.value : '' });
      }
    }).observe(st, { childList: true, characterData: true, subtree: true });
  });
})();
</script>
    <?php
}, 99);

// ===== フォームを、メールアプリを開かずに直接送れるようにする =====
// 固定ページの本文に書かれた data-endpoint="" を、送信用ファイルの場所に差し替えます。
// （ブロックテーマでは本文の出力経路が一定しないため、ページ全体の出力で差し替えます）
add_action('template_redirect', function () {
    if (is_admin() || !is_page()) {
        return;
    }
    ob_start(function ($html) {
        if (!is_string($html) || strpos($html, 'data-endpoint=""') === false) {
            return $html;
        }
        $html = str_replace('data-endpoint=""', 'data-endpoint="' . esc_attr(NKYS_FORM_ENDPOINT) . '"', $html);
        // ロボット対策：ページを開いた時刻の札（署名つき）をフォームに入れる。nk-form.php が確かめる
        $token = nkys_form_token();
        if ($token !== '') {
            $html = preg_replace(
                '/(<form\b[^>]*\bdata-endpoint="[^"]+"[^>]*>)/u',
                '$1<input type="hidden" name="_nk_t" value="' . esc_attr($token) . '">',
                $html
            ) ?? $html;
        }
        // 複数選べる選択肢（チェックボックス）を、すべて送れる名前にする（例：name="ご相談の内容" → name="ご相談の内容[]"）
        return preg_replace_callback('/(<input\b[^>]*\btype="checkbox"[^>]*\bname=")([^"\[\]]+)(")/u', function ($m) {
            return $m[2] === 'プライバシーポリシーに同意' ? $m[0] : $m[1] . $m[2] . '[]' . $m[3];
        }, $html) ?? $html;
    });
}, 1);

/**
 * フォームの札の合言葉。nk-form.php と共有するため、公開フォルダの wp-content/ にファイルで置く
 * （中身は PHP なので、ブラウザから開いても何も表示されない）。なければ初回に作る。
 */
function nkys_form_secret(): string {
    $file = WP_CONTENT_DIR . '/nk-form-secret.php';
    if (is_file($file)) {
        $v = include $file;
        if (is_string($v) && strlen($v) >= 32) {
            return $v;
        }
    }
    $v = bin2hex(random_bytes(32));
    if (@file_put_contents($file, "<?php\n// nk-form.php の送信チェック用（自動で作成。消すと作り直されます）\nreturn '" . $v . "';\n", LOCK_EX) === false) {
        return '';
    }
    return $v;
}

function nkys_form_token(): string {
    $secret = nkys_form_secret();
    if ($secret === '') {
        return '';
    }
    $ts = (string)time();
    return $ts . '.' . hash_hmac('sha256', $ts, $secret);
}

// ===== 載せているメールアドレスを、ロボットに読まれにくくする（迷惑メール対策） =====
// 表示とリンクはそのままに、HTML の中では文字を数値の形（&#121; など）に置き換えます。
// <script> と <style> の中は変えません（壊れるため）。
add_action('template_redirect', function () {
    if (is_admin() || is_feed() || (defined('REST_REQUEST') && REST_REQUEST)) {
        return;
    }
    ob_start(function ($html) {
        if (!is_string($html) || stripos($html, '@nekoyashiki.life') === false) {
            return $html;
        }
        $parts = preg_split('~(<script\b.*?</script>|<style\b.*?</style>)~is', $html, -1, PREG_SPLIT_DELIM_CAPTURE);
        if (!is_array($parts)) {
            return $html;
        }
        foreach ($parts as $i => $part) {
            if ($i % 2 === 1) {
                continue;   // script / style
            }
            $parts[$i] = preg_replace_callback('/(mailto:)?[A-Za-z0-9._%+-]+@nekoyashiki\.life/', function ($m) {
                return antispambot($m[0], 0);
            }, $part) ?? $part;
        }
        return implode('', $parts);
    });
}, 0);

// ===== コメントとピンバックを止める（このサイトはコメント機能を使っていないため。迷惑コメント対策） =====
add_filter('comments_open', '__return_false', 20);
add_filter('pings_open', '__return_false', 20);
add_filter('comments_array', '__return_empty_array', 20);
add_filter('feed_links_show_comments_feed', '__return_false');
add_filter('xmlrpc_methods', function ($methods) {
    unset($methods['pingback.ping'], $methods['pingback.extensions.getPingbacks']);
    return $methods;
});
add_filter('wp_headers', function ($headers) {
    unset($headers['X-Pingback']);
    return $headers;
});

// ===== 使っていないページを、正しいページへ転送する =====
add_action('template_redirect', function () {
    if (is_admin()) {
        return;
    }
    $to = '';
    if (is_page('privacy-policy')) {
        $to = '/privacy/';                      // WordPress 初期の英語タイトルのページ
    } elseif (is_singular('post') || is_category() || is_tag() || is_date() || (is_home() && !is_front_page())) {
        $to = '/blog/';                         // 「Hello world!」など初期の投稿（コラムは /blog/ にある）
    } elseif (is_author()) {
        $to = '/';                              // 投稿者ページ（ログイン名が見えてしまうため）
    } elseif (is_comment_feed()) {
        $to = '/';
    }
    if ($to !== '') {
        wp_safe_redirect(home_url($to), 301);
        exit;
    }
}, 5);

// ===== サイトマップ =====
// 投稿者・初期の投稿・カテゴリを外し、Astro で書き出しているデザインとコラムのページを加えます。
add_filter('wp_sitemaps_add_provider', function ($provider, $name) {
    return in_array($name, ['users', 'taxonomies'], true) ? false : $provider;
}, 10, 2);
add_filter('wp_sitemaps_post_types', function ($types) {
    unset($types['post']);
    return $types;
});
add_filter('wp_sitemaps_posts_query_args', function ($args, $post_type) {
    if ($post_type === 'page') {
        $pp = get_page_by_path('privacy-policy');
        if ($pp) {
            $args['post__not_in'] = array_merge($args['post__not_in'] ?? [], [$pp->ID]);
        }
    }
    return $args;
}, 10, 2);
add_action('init', function () {
    if (!function_exists('wp_register_sitemap_provider') || !class_exists('WP_Sitemaps_Provider')) {
        return;
    }
    if (!class_exists('NKYS_Static_Sitemap')) {
        class NKYS_Static_Sitemap extends WP_Sitemaps_Provider {
            public function __construct() {
                $this->name = 'static';
                $this->object_type = 'static';
            }
            public function get_url_list($page_num, $object_subtype = '') {
                return [
                    ['loc' => home_url('/design/')],
                ];
            }
            public function get_max_num_pages($object_subtype = '') {
                return 1;
            }
        }
    }
    wp_register_sitemap_provider('static', new NKYS_Static_Sitemap());
});
add_filter('robots_txt', function ($output) {
    return rtrim((string) $output) . "\nSitemap: " . home_url('/blog/sitemap.xml') . "\n";
}, 20);

// ===== 細かな整理 =====
remove_action('wp_head', 'wp_generator');               // WordPress のバージョン表記を出さない
remove_action('wp_head', 'rsd_link');
remove_action('wp_head', 'wlwmanifest_link');
add_filter('the_generator', '__return_empty_string');
