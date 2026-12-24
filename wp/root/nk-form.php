<?php
/**
 * nekoyashiki お問い合わせフォームの送信処理（WordPress の固定ページのフォーム用）
 *
 * /contact/（お問い合わせ）と /truck-ad/（車両広告の掲載）のフォームから送られた内容を、
 * 事業者あてにメールで送り、お客様には受付の自動返信を送ります。
 * ページの JavaScript から送られた場合は JSON を返し、それ以外は完了・エラーの表示に移動します。
 *
 * リポジトリ nekoyashiki711/hp の wp/root/ で管理し、公開フォルダの直下に置きます。
 * 宛先や文面を変えるときは、下の設定だけを書き換えてください。
 */

// ===== 設定 =====
const MAIL_TO     = 'yukky@nekoyashiki.life';   // 届け先
const MAIL_FROM   = 'yukky@nekoyashiki.life';   // 差出人（このドメインのアドレスにしてください）
const FROM_NAME   = 'nekoyashiki';
const SITE_HOSTS  = ['nekoyashiki.life', 'www.nekoyashiki.life'];
const RATE_LIMIT  = 5;     // 同じ接続元から
const RATE_WINDOW = 600;   // この秒数のあいだに送れる回数
const MAX_FIELDS  = 40;
const MIN_SECONDS = 3;        // ページを開いてから送信までの最短秒数（これより速いものはロボットとみなす）
const MAX_TOKEN_AGE = 86400 * 7; // ページを開いてから送信までの最長秒数
const FREE_TEXT_FIELDS = ['お名前', 'ご担当者名・部署名', 'ご担当者名', '会社名・屋号', '会社名', 'ご相談の内容（詳しく）', 'ご質問・ご要望'];
const MAX_URLS    = 2;        // 本文の URL がこれより多いと「迷惑の疑い」にする
const REPLY_PER_ADDRESS_WINDOW = 1800; // 同じ宛先への自動返信は、この秒数に1回まで
const REPLY_PER_DAY = 30;     // 自動返信の1日の上限（超えた分は事業者あてだけ届く）
// 送信の合言葉（ページの表示時に WordPress が作るファイル。リポジトリには置かない）
const SECRET_FILE = __DIR__ . '/wp-content/nk-form-secret.php';
const SIGNATURE   = <<<TXT
──────────────────
nekoyashiki（ねこやしき）
〒980-0822 宮城県仙台市青葉区立町10-1
TEL 080-2815-3758（平日 9:00〜19:00）
https://nekoyashiki.life/
──────────────────
TXT;
// ================

mb_language('uni');
mb_internal_encoding('UTF-8');
date_default_timezone_set('Asia/Tokyo');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$wantsJson = stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;

function finish(bool $ok, int $status = 200, string $message = ''): void {
    global $wantsJson;
    if ($wantsJson) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
    } else {
        $back = '/contact/';
        $ref = (string)($_SERVER['HTTP_REFERER'] ?? '');
        if ($ref !== '' && in_array(strtolower((string)parse_url($ref, PHP_URL_HOST)), SITE_HOSTS, true)) {
            $back = (string)parse_url($ref, PHP_URL_PATH) ?: '/contact/';
        }
        header('Location: ' . $back . ($ok ? '?sent=1' : '?error=1'), true, 303);
    }
    exit;
}

/** 1行の値：改行や制御文字を取り除く（メールヘッダーへの差し込み対策） */
function one_line(string $v, int $max = 200): string {
    $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';
    return mb_substr(trim($v), 0, $max);
}

/** 複数行の値 */
function multi_line(string $v, int $max = 5000): string {
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    $v = preg_replace('/[\x00-\x08\x0B-\x1F\x7F]+/u', '', $v) ?? '';
    return mb_substr(trim($v), 0, $max);
}

/** 自動返信を送ってよいか（同じ宛先は REPLY_PER_ADDRESS_WINDOW 秒に1回、全体で1日 REPLY_PER_DAY 通まで） */
function reply_allowed(string $email): bool {
    $dir = sys_get_temp_dir();
    $now = time();
    $addrFile = $dir . '/nk_reply_' . hash('sha256', strtolower($email));
    if (is_file($addrFile) && (int)@file_get_contents($addrFile) > $now - REPLY_PER_ADDRESS_WINDOW) return false;
    $dayFile = $dir . '/nk_reply_day_' . date('Ymd');
    $count = is_file($dayFile) ? (int)@file_get_contents($dayFile) : 0;
    if ($count >= REPLY_PER_DAY) return false;
    @file_put_contents($dayFile, (string)($count + 1), LOCK_EX);
    @file_put_contents($addrFile, (string)$now, LOCK_EX);
    return true;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Location: /contact/', true, 303);
    exit;
}

// ほかのサイトから送られたもの、送信元がわからないものは受け付けない
// （ブラウザから送ると Origin か Referer が必ず付く。付かないのは、ほぼロボットの直接送信）
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin === '' || $origin === 'null') $origin = $_SERVER['HTTP_REFERER'] ?? '';
$host = strtolower((string)parse_url((string)$origin, PHP_URL_HOST));
if (!in_array($host, SITE_HOSTS, true)) finish(false, 403, '送信元を確認できませんでした。お手数ですが、お電話かメールでご連絡ください。');

// ロボット対策（人には見えない欄に入力があれば、送ったふりをして終える）
if (trim((string)($_POST['_gotcha'] ?? '')) !== '') finish(true);

// 迷惑の疑いの理由（疑いがあるものは事業者あてにだけ印を付けて届け、自動返信は送らない）
$suspect = [];

// ページを開いた時刻の札（WordPress がフォームに入れる。署名つきなので書き換えられない）
$secret = is_file(SECRET_FILE) ? (string)(include SECRET_FILE) : '';
if (strlen($secret) >= 32) {
    $token = (string)($_POST['_nk_t'] ?? '');
    $parts = explode('.', $token, 2);
    $ts = (int)($parts[0] ?? 0);
    if (count($parts) !== 2 || !hash_equals(hash_hmac('sha256', (string)$ts, $secret), $parts[1])) {
        $suspect[] = 'フォームの札がない・正しくない';
    } else {
        $age = time() - $ts;
        if ($age < MIN_SECONDS) finish(true);   // 人には無理な速さ。送ったふりをして終える
        if ($age > MAX_TOKEN_AGE) $suspect[] = 'ページを開いてから時間がたちすぎている';
    }
}

// 入力を、送られた順に読む（同じ名前の選択肢が複数あるものは「、」でつなぐ）
$fields = [];
foreach ($_POST as $key => $value) {
    $key = one_line((string)$key, 60);
    if ($key === '' || $key === '_gotcha' || $key === '_nk_t') continue;
    if (count($fields) >= MAX_FIELDS) break;
    if (is_array($value)) {
        $parts = [];
        foreach ($value as $v) {
            if (is_string($v) && trim($v) !== '') $parts[] = one_line($v, 200);
        }
        $value = implode('、', $parts);
    } else {
        $value = multi_line((string)$value);
    }
    $fields[$key] = $value;
}

$email   = one_line($fields['email'] ?? '', 254);
$type    = one_line($fields['種類'] ?? 'お問い合わせ', 40);
$name    = '';
foreach (['お名前', 'ご担当者名・部署名', 'ご担当者名', '会社名・屋号', '会社名'] as $k) {
    if (($fields[$k] ?? '') !== '') { $name = one_line($fields[$k], 100); break; }
}
$tel = one_line($fields['電話番号'] ?? '', 30);

$errors = [];
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'メールアドレス';
if ($name === '') $errors[] = 'お名前';
if ($tel !== '' && !preg_match('/^[0-9０-９+＋()（）\-－ー‐ ]{6,30}$/u', $tel)) $errors[] = '電話番号';
if (($fields['プライバシーポリシーに同意'] ?? '') !== '同意する') $errors[] = 'プライバシーポリシーへの同意';
if ($errors) finish(false, 422, '次の項目をご確認ください：' . implode('、', $errors));

// 内容から見た迷惑の疑い
// 判定は、お客様が自由に書く欄だけで行う（選択肢の文字は日本語なので、判定に混ぜない）
$free = array_intersect_key($fields, array_flip(FREE_TEXT_FIELDS));
$all = implode("\n", $free);
$urls = preg_match_all('~https?://|www\.|\[url|<a\s~i', $all);
$hasJa = preg_match('/[\x{3040}-\x{30FF}\x{4E00}-\x{9FFF}]/u', $all) === 1;
if ($urls > 0 && !$hasJa) finish(true);   // 日本語がなく URL だけ載せた宣伝は、送ったふりをして終える
if (preg_match('/[\x{0400}-\x{04FF}]/u', $all)) $suspect[] = 'キリル文字（ロシア語など）';
if ($urls > MAX_URLS) $suspect[] = "URL が {$urls} 個";
if (!$hasJa) $suspect[] = '日本語がない';
if (preg_match('~https?://|www\.~i', $name)) $suspect[] = 'お名前に URL';

// 連続送信の制限
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rateFile = sys_get_temp_dir() . '/nk_form_' . hash('sha256', $ip);
$now = time();
$hits = array_filter(
    is_file($rateFile) ? array_map('intval', explode(',', (string)file_get_contents($rateFile))) : [],
    fn($t) => $t > $now - RATE_WINDOW
);
if (count($hits) >= RATE_LIMIT) finish(false, 429, '短い時間に何度も送信されたため、受け付けを止めています。時間をおいて、またはお電話でご連絡ください。');
$hits[] = $now;
@file_put_contents($rateFile, implode(',', $hits), LOCK_EX);

// 本文
$lines = [];
foreach ($fields as $k => $v) {
    if ($k === 'プライバシーポリシーに同意') continue;
    $label = $k === 'email' ? 'メールアドレス' : $k;
    $lines[] = "【{$label}】\n" . ($v !== '' ? $v : '（未入力）');
}
$body = implode("\n\n", $lines);
$date = date('Y年n月j日 H:i');
$page = one_line((string)parse_url((string)($_SERVER['HTTP_REFERER'] ?? ''), PHP_URL_PATH), 100);

$from = mb_encode_mimeheader(FROM_NAME) . ' <' . MAIL_FROM . '>';
$params = '-f' . MAIL_FROM;

// 1. 事業者あて（返信するとお客様に届くよう Reply-To を設定）
$adminSubject = ($suspect ? '【要確認・迷惑の疑い】' : '【HPお問い合わせ】') . "{$type}／{$name} 様";
$adminBody = "ホームページのフォームから送信がありました。\n受付日時：{$date}\n送信したページ：{$page}\n"
    . ($suspect ? "\n※迷惑な送信の疑いがあるため、お客様への自動返信は送っていません（理由：" . implode('、', $suspect) . "）。\n　本物のお問い合わせなら、このメールに返信してご連絡ください。\n" : '')
    . "\n{$body}\n\n――\n送信元IP：{$ip}\n";
$sent = mb_send_mail(MAIL_TO, $adminSubject, $adminBody, "From: {$from}\r\nReply-To: {$email}", $params);
if (!$sent) finish(false, 500, '送信できませんでした。お手数ですが、お電話かメールでご連絡ください。');

// 2. お客様あての自動返信
// 第三者のアドレスを入れて迷惑メールを送らせる悪用を防ぐため、
//  ・入力された本文は載せない（お名前も URL を含むなら載せない）
//  ・疑いのある送信、同じ宛先への短時間の繰り返し、1日の上限を超えた分には送らない
if (!$suspect && reply_allowed($email)) {
    $replyName = (mb_strlen($name) <= 40) ? $name : mb_substr($name, 0, 40);
    $replySubject = '【nekoyashiki】お問い合わせを受け付けました';
    $replyBody = "{$replyName} 様\n\n"
        . "nekoyashiki（ねこやしき）にお問い合わせいただき、ありがとうございます。\n"
        . "「{$type}」のお問い合わせを、{$date} に受け付けました。\n"
        . "内容を確認して、折り返しご連絡します。\n\n"
        . "※このメールは自動でお送りしています。\n"
        . "※お心当たりがない場合は、どなたかがアドレスを誤って入力した可能性があります。お手数ですがこのメールを破棄してください。\n\n"
        . SIGNATURE . "\n";
    mb_send_mail($email, $replySubject, $replyBody, "From: {$from}", $params);
}

finish(true);
