<?php
/**
 * One file, one key: the two public forms post here and this sends the mail.
 *
 * DirectAdmin runs PHP, so this is the fewest moving parts: no extra service, no
 * build step, and one place to look when a form goes quiet. It posts to Resend's
 * API over HTTPS.
 *
 * Setup: put this file beside the uploaded site (e.g. public_html/mail/membership-mail.php),
 * create mail-config.php next to it with the key, and set the allowed origin below.
 */

declare(strict_types=1);

header('Content-Type: application/json');

// Only the membership site may call this.
$allowed = ['https://members.pranglobal.com', 'https://pranglobal.com', 'http://localhost:3000', 'http://localhost:3200'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && !in_array($origin, $allowed, true)) {
    http_response_code(403);
    echo json_encode(['error' => 'Origin not allowed.']);
    exit;
}
if ($origin !== '') {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'POST only.']);
    exit;
}

$configPath = __DIR__ . '/mail-config.php';
if (!is_file($configPath)) {
    http_response_code(503);
    echo json_encode(['error' => 'Mail is not configured yet: mail-config.php is missing. Nothing was sent.']);
    exit;
}
$config = require $configPath;   // ['api_key' => '...', 'from' => '...', 'to' => '...']

$raw = file_get_contents('php://input') ?: '';
$body = json_decode($raw, true);
if (!is_array($body)) {
    http_response_code(400);
    echo json_encode(['error' => 'Could not read the form.']);
    exit;
}

// A hidden field no person fills in. If it has a value, the sender was a script.
if (!empty($body['website_hp'])) {
    echo json_encode(['ok' => true]);
    exit;
}

$kind = ($body['kind'] ?? '') === 'intake' ? 'intake' : 'request';
$field = static function (array $b, string $k): string {
    $v = $b[$k] ?? '';
    return is_string($v) ? trim($v) : '';
};

$name = $field($body, 'name');
$email = $field($body, 'email');
if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['error' => 'A name and a valid email address are required.']);
    exit;
}

$lines = [];
foreach ($body as $k => $v) {
    if (in_array($k, ['website_hp', 'consent'], true)) continue;
    if (is_string($v) && trim($v) !== '') {
        $lines[] = strtoupper(str_replace('_', ' ', $k)) . ': ' . trim($v);
    }
}
$text = ($kind === 'intake' ? "Membership intake\n\n" : "Membership request\n\n") . implode("\n", $lines);

$payload = json_encode([
    'from' => $config['from'],
    'to' => [$config['to']],
    'reply_to' => $email,
    'subject' => $kind === 'intake' ? "Membership intake: {$name}" : "Membership request: {$name}",
    'text' => $text,
]);

$ch = curl_init('https://api.resend.com/emails');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 20,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $config['api_key'],
        'Content-Type: application/json',
    ],
    CURLOPT_POSTFIELDS => $payload,
]);
$response = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($response === false || $status >= 400) {
    error_log('membership-mail: ' . ($curlError ?: $response));
    http_response_code(502);
    echo json_encode(['error' => 'The message could not be sent just now. Nothing was lost: please try again, or write to contact@pranglobal.com.']);
    exit;
}

// The request is also written to Supabase by the browser before this call, so a
// mail failure never loses it. This endpoint only sends.
echo json_encode(['ok' => true]);
