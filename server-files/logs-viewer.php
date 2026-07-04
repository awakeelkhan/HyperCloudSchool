<?php
/**
 * HyperCloud School — Activation Logs Viewer
 * Upload to: https://hypercloud.pk/hypercloudschool/logs-viewer.php
 * IMPORTANT: Protect this file with a password (see below)
 */

// ── Password Protection ────────────────────────────────────────────────────
define('VIEWER_PASSWORD', 'hypercloud2026'); // CHANGE THIS

if (!isset($_GET['pass']) || $_GET['pass'] !== VIEWER_PASSWORD) {
    http_response_code(403);
    die('<h2 style="font-family:sans-serif;color:#c00">Access Denied. Append ?pass=YOUR_PASSWORD to the URL.</h2>');
}

// ── Load logs ──────────────────────────────────────────────────────────────
$json_file = __DIR__ . '/activation_logs.jsonl';
$logs = [];

if (file_exists($json_file)) {
    $lines = array_filter(explode("\n", file_get_contents($json_file)));
    foreach (array_reverse($lines) as $line) {
        $entry = json_decode($line, true);
        if ($entry) $logs[] = $entry;
    }
}

$total      = count($logs);
$activations = count(array_filter($logs, fn($l) => ($l['event'] ?? '') === 'activation'));
$expirations = count(array_filter($logs, fn($l) => ($l['event'] ?? '') === 'expiry'));
$schools    = count(array_unique(array_column($logs, 'school')));
$keys       = count(array_unique(array_column($logs, 'key')));
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HyperCloud School — Activation Logs</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f7fa; color: #1a2332; }
  .header { background: linear-gradient(135deg, #1B4F72, #2980B9); color: white; padding: 24px 32px; }
  .header h1 { font-size: 22px; font-weight: 800; }
  .header p  { font-size: 13px; opacity: .7; margin-top: 4px; }
  .stats { display: flex; gap: 16px; padding: 20px 32px; flex-wrap: wrap; }
  .stat { background: white; border-radius: 12px; padding: 16px 24px; min-width: 140px;
          box-shadow: 0 1px 4px rgba(0,0,0,.08); }
  .stat .val { font-size: 28px; font-weight: 900; color: #1B4F72; }
  .stat .lbl { font-size: 11px; color: #888; margin-top: 2px; text-transform: uppercase; letter-spacing: .05em; }
  .container { padding: 0 32px 32px; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; background: white; border-radius: 12px;
          overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,.08); font-size: 13px; }
  thead tr { background: #f0f4f8; }
  th { padding: 12px 14px; text-align: left; font-size: 11px; font-weight: 700;
       text-transform: uppercase; letter-spacing: .05em; color: #666; white-space: nowrap; }
  td { padding: 11px 14px; border-bottom: 1px solid #f0f2f5; white-space: nowrap; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: #f7faff; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }
  .badge-annual   { background: #e0f2fe; color: #0369a1; }
  .badge-lifetime { background: #dcfce7; color: #166534; }
  .badge-trial    { background: #fef3c7; color: #92400e; }
  .key  { font-family: monospace; font-size: 12px; color: #7c3aed; }
  .dl { margin: 16px 0; display: flex; gap: 10px; align-items: center; }
  .dl a { padding: 8px 16px; background: #1B4F72; color: white; border-radius: 8px;
          text-decoration: none; font-size: 13px; font-weight: 600; }
  .dl a:hover { background: #2980B9; }
  .empty { text-align: center; padding: 60px; color: #aaa; font-size: 15px; }
</style>
</head>
<body>

<div class="header">
  <h1>🔑 HyperCloud School — Activation Logs</h1>
  <p>All software activations across installed copies</p>
</div>

<div class="stats">
  <div class="stat"><div class="val"><?= $total ?></div><div class="lbl">Total Events</div></div>
  <div class="stat"><div class="val" style="color:#16a34a"><?= $activations ?></div><div class="lbl">Activations</div></div>
  <div class="stat"><div class="val" style="color:#dc2626"><?= $expirations ?></div><div class="lbl">Expirations</div></div>
  <div class="stat"><div class="val"><?= $schools ?></div><div class="lbl">Unique Schools</div></div>
  <div class="stat"><div class="val"><?= $keys ?></div><div class="lbl">Unique Keys</div></div>
</div>

<div class="container">
  <div class="dl">
    <strong style="font-size:13px;color:#555">Download:</strong>
    <a href="activation_logs.csv?pass=<?= htmlspecialchars($_GET['pass']) ?>">📥 CSV</a>
    <a href="activation_logs.jsonl?pass=<?= htmlspecialchars($_GET['pass']) ?>">📥 JSONL</a>
  </div>

  <?php if (empty($logs)): ?>
    <div class="empty">No activation logs yet. They will appear here once a school activates the software.</div>
  <?php else: ?>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Timestamp</th>
        <th>Event</th>
        <th>School</th>
        <th>License Key</th>
        <th>Plan</th>
        <th>Expiry</th>
        <th>Contact</th>
        <th>City</th>
        <th>App Ver.</th>
        <th>Hostname</th>
        <th>OS</th>
        <th>Username</th>
        <th>IP Address</th>
      </tr>
    </thead>
    <tbody>
    <?php foreach ($logs as $i => $log): ?>
      <?php $isExpiry = ($log['event'] ?? '') === 'expiry'; ?>
      <tr style="<?= $isExpiry ? 'background:#fff5f5' : '' ?>">
        <td style="color:#aaa;font-size:11px"><?= $total - $i ?></td>
        <td><?= htmlspecialchars(substr($log['timestamp'] ?? '', 0, 19)) ?></td>
        <td>
          <?php if ($isExpiry): ?>
            <span class="badge" style="background:#fee2e2;color:#dc2626">⚠ Expired</span>
          <?php else: ?>
            <span class="badge" style="background:#dcfce7;color:#166534">✓ Activated</span>
          <?php endif; ?>
        </td>
        <td><strong><?= htmlspecialchars($log['school'] ?? '—') ?></strong></td>
        <td><span class="key"><?= htmlspecialchars($log['key'] ?? '—') ?></span></td>
        <td>
          <?php $plan = strtolower($log['plan'] ?? ''); ?>
          <span class="badge badge-<?= htmlspecialchars($plan) ?>">
            <?= htmlspecialchars(ucfirst($plan)) ?>
          </span>
        </td>
        <td><?= htmlspecialchars($log['expiry'] ?? '—') ?></td>
        <td><?= htmlspecialchars($log['contact'] ?? '—') ?></td>
        <td><?= htmlspecialchars($log['city'] ?? '—') ?></td>
        <td><?= htmlspecialchars($log['app_version'] ?? '—') ?></td>
        <td><?= htmlspecialchars($log['hostname'] ?? '—') ?></td>
        <td><?= htmlspecialchars(($log['platform'] ?? '') . ' ' . ($log['os_release'] ?? '')) ?></td>
        <td><?= htmlspecialchars($log['username'] ?? '—') ?></td>
        <td><?= htmlspecialchars($log['ip'] ?? '—') ?></td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  <?php endif; ?>
</div>

</body>
</html>
