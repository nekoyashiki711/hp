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

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Location: /contact/', true, 303);
    exit;
}

// ほかのサイトから送られたものは受け付けない
$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
if ($origin !== '') {
    $host = strtolower((string)parse_url($origin, PHP_URL_HOST));
    if (!in_array($host, SITE_HOSTS, true)) finish(false, 403, '送信元を確認できませんでした。');
}

// ロボット対策（人には見えない欄に入力があれば、送ったふりをして終える）
if (trim((string)($_POST['_gotcha'] ?? '')) !== '') finish(true);

// 入力を、送られた順に読む（同じ名前の選択肢が複数あるものは「、」でつなぐ）
$fields = [];
foreach ($_POST as $key => $value) {
    $key = one_line((string)$key, 60);
    if ($key === '' || $key === '_gotcha') continue;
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
$adminSubject = "【HPお問い合わせ】{$type}／{$name} 様";
$adminBody = "ホームページのフォームから送信がありました。\n受付日時：{$date}\n送信したページ：{$page}\n\n{$body}\n\n――\n送信元IP：{$ip}\n";
$sent = mb_send_mail(MAIL_TO, $adminSubject, $adminBody, "From: {$from}\r\nReply-To: {$email}", $params);
if (!$sent) finish(false, 500, '送信できませんでした。お手数ですが、お電話かメールでご連絡ください。');

// 2. お客様あての自動返信
$replySubject = '【nekoyashiki】お問い合わせを受け付けました';
$replyBody = "{$name} 様\n\n"
    . "nekoyashiki（ねこやしき）にお問い合わせいただき、ありがとうございます。\n"
    . "以下の内容で受け付けました。内容を確認して、折り返しご連絡します。\n\n"
    . "※このメールは自動でお送りしています。\n"
    . "※お心当たりがない場合は、お手数ですがこのメールを破棄してください。\n\n"
    . $body . "\n\n" . SIGNATURE . "\n";
mb_send_mail($email, $replySubject, $replyBody, "From: {$from}", $params);

finish(true);
