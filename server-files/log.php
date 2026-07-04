<?php
/**
 * HyperCloud School — Activation Log Receiver
 * Upload to: https://hypercloud.pk/hypercloudschool/log.php
 */

// ── Security ──────────────────────────────────────────────────────────────
// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Method Not Allowed');
}

// ── Parse JSON body ────────────────────────────────────────────────────────
$raw  = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!$data || !isset($data['key'])) {
    http_response_code(400);
    exit('Bad Request');
}

// ── Sanitize ───────────────────────────────────────────────────────────────
function s($val) {
    return htmlspecialchars(strip_tags(trim((string)($val ?? ''))), ENT_QUOTES, 'UTF-8');
}

$log = [
    'timestamp'   => s($data['timestamp']   ?? date('c')),
    'event'       => s($data['event']        ?? 'activation'),
    'key'         => s($data['key']          ?? ''),
    'school'      => s($data['school']       ?? ''),
    'contact'     => s($data['contact']      ?? ''),
    'city'        => s($data['city']         ?? ''),
    'plan'        => s($data['plan']         ?? ''),
    'expiry'      => s($data['expiry']       ?? ''),
    'hostname'    => s($data['hostname']     ?? ''),
    'platform'    => s($data['platform']     ?? ''),
    'os_release'  => s($data['os_release']   ?? ''),
    'username'    => s($data['username']     ?? ''),
    'app_version' => s($data['app_version']  ?? ''),
    'ip'          => s($_SERVER['REMOTE_ADDR'] ?? ''),
];

// ── Append to CSV log ──────────────────────────────────────────────────────
$log_file = __DIR__ . '/activation_logs.csv';
$write_header = !file_exists($log_file);

$fp = fopen($log_file, 'a');
if ($fp) {
    if ($write_header) {
        fputcsv($fp, array_keys($log));
    }
    fputcsv($fp, array_values($log));
    fclose($fp);
}

// ── Append to JSON log (one object per line) ───────────────────────────────
$json_file = __DIR__ . '/activation_logs.jsonl';
file_put_contents($json_file, json_encode($log) . "\n", FILE_APPEND | LOCK_EX);

// ── Done ───────────────────────────────────────────────────────────────────
http_response_code(200);
echo json_encode(['ok' => true]);
