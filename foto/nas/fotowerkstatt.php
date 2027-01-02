<?php
// Fotowerkstatt: Ablage für den Abgleich auf dem eigenen NAS.
// Diese eine Datei in einen Webordner des NAS legen. Daneben entsteht der Ordner „fotowerkstatt-daten“.
// Alles ist schon auf Mac und iPad verschlüsselt. Das NAS bewahrt es nur auf und kann weder Fotos noch Namen lesen.
// Der erste Abgleich-Code, der sich meldet, nimmt die Ablage in Besitz; andere werden abgewiesen.
// Für einen neuen Code den Ordner „fotowerkstatt-daten“ auf dem NAS löschen.

const ERLAUBT = ['https://moschlag.github.io']; // nur diese Webseite darf zugreifen
const ORDNER = __DIR__ . '/fotowerkstatt-daten';
const KENNUNG = '/^[foeb][0-9a-f]{40}(-\d{1,4})?$/D';
const GROESSTE = 6000000; // Bytes je Stück

error_reporting(0); ini_set('display_errors', '0');
$von = $_SERVER['HTTP_ORIGIN'] ?? '';
header('Vary: Origin'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
if (in_array($von, ERLAUBT, true)) {
  header('Access-Control-Allow-Origin: ' . $von);
  header('Access-Control-Allow-Methods: POST, OPTIONS');
  header('Access-Control-Allow-Headers: Content-Type');
  header('Access-Control-Allow-Private-Network: true');
  header('Access-Control-Max-Age: 600');
}
$art = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($art === 'OPTIONS') { http_response_code(204); exit; }

function antwort($d, $code = 200) { http_response_code($code); header('Content-Type: application/json'); echo json_encode($d, JSON_UNESCAPED_SLASHES); exit; }
function bereit() { // Ordner anlegen und gegen direktes Abrufen schützen
  if (!is_dir(ORDNER) && !@mkdir(ORDNER, 0700)) return false;
  if (!is_file(ORDNER . '/.htaccess')) @file_put_contents(ORDNER . '/.htaccess', "Require all denied\nDeny from all\n");
  if (!is_file(ORDNER . '/index.html')) @file_put_contents(ORDNER . '/index.html', '');
  return is_writable(ORDNER);
}
function ablage($id) { return ORDNER . '/' . substr($id, 1, 2) . '/' . $id; }
function schreibe($pfad, $inhalt) { // erst fertig schreiben, dann umbenennen: nie halbe Dateien
  $o = dirname($pfad); if (!is_dir($o) && !@mkdir($o, 0700) && !is_dir($o)) return false;
  $t = $pfad . '.' . bin2hex(random_bytes(4)) . '.neu';
  if (@file_put_contents($t, $inhalt) !== strlen($inhalt)) { @unlink($t); return false; }
  if (!@rename($t, $pfad)) { @unlink($t); return false; }
  return true;
}

if ($art !== 'POST') { // im Browser geöffnet: kurze Selbstprüfung
  $ok = bereit(); $tls = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  header('Content-Type: text/html; charset=utf-8');
  echo '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Fotowerkstatt</title><body style="font:17px/1.5 system-ui;max-width:560px;margin:40px auto;padding:0 20px"><h1>Fotowerkstatt</h1><p>PHP läuft auf deinem NAS.</p><ul>';
  echo '<li>' . ($ok ? 'In Ordnung: Die Ablage kann gespeichert werden.' : '<b>Es fehlt noch etwas:</b> PHP darf in diesem Ordner nicht schreiben. Gib der Benutzergruppe „http“ Lese- und Schreibrechte für den Webordner.') . '</li>';
  echo '<li>' . ($tls ? 'In Ordnung: Die Verbindung ist sicher (https).' : '<b>Es fehlt noch etwas:</b> Diese Seite ist ohne https geöffnet. Die App braucht die Adresse mit https.') . '</li>';
  echo '</ul>' . ($ok && $tls ? '<p>Kopiere jetzt die Adresse dieser Seite in die App: „Abgleich“, „Über das NAS“.</p>' : '') . '</body></html>';
  exit;
}

if ($von !== '' && !in_array($von, ERLAUBT, true)) antwort(['fehler' => 'herkunft'], 403);
$roh = file_get_contents('php://input'); $m = json_decode($roh, true);
if (!is_array($m)) antwort(['fehler' => strlen($roh) ? 'anfrage' : 'zu gross'], strlen($roh) ? 400 : 413);
$pass = $m['pass'] ?? ''; if (!is_string($pass) || !preg_match('/^[0-9a-f]{64}$/D', $pass)) antwort(['fehler' => 'anfrage'], 400);
if (!bereit()) antwort(['fehler' => 'schreibrechte'], 507);

$schloss = @fopen(ORDNER . '/schloss', 'c'); if (!$schloss) antwort(['fehler' => 'schreibrechte'], 507);
$nurLesen = in_array($m['was'] ?? '', ['seit', 'hole'], true) && is_file(ORDNER . '/besitzer');
flock($schloss, $nurLesen ? LOCK_SH : LOCK_EX);

$hash = hash('sha256', $pass); $besitz = @file_get_contents(ORDNER . '/besitzer');
if ($besitz === false || $besitz === '') { if (is_file(ORDNER . '/verzeichnis.json')) antwort(['fehler' => 'beschaedigt'], 500); if (!schreibe(ORDNER . '/besitzer', $hash)) antwort(['fehler' => 'schreibrechte'], 507); }
elseif (!hash_equals($besitz, $hash)) { usleep(400000); antwort(['fehler' => 'code'], 403); }

// Verzeichnis: n = laufende Nummer, l = Kennung → [Nummer, Stand]; marke wechselt, wenn die Ablage neu beginnt
$v = ['n' => 0, 'marke' => '', 'l' => []];
if (is_file(ORDNER . '/verzeichnis.json')) { $v = json_decode(file_get_contents(ORDNER . '/verzeichnis.json'), true); if (!is_array($v) || !isset($v['l'])) antwort(['fehler' => 'beschaedigt'], 500); }
if ($v['marke'] === '') $v['marke'] = bin2hex(random_bytes(8));

switch ($m['was'] ?? '') {
  case 'seit': // alles, was sich nach Nummer n geändert hat
    $n = ($m['marke'] ?? '') === $v['marke'] ? (int)($m['n'] ?? 0) : 0; $l = [];
    foreach ($v['l'] as $id => $e) if ($e[0] > $n) $l[] = [$id, $e[0], $e[1]];
    antwort(['n' => $v['n'], 'marke' => is_file(ORDNER . '/verzeichnis.json') ? $v['marke'] : '', 'l' => $l]);
  case 'hole':
    $aus = []; $summe = 0; $rest = [];
    foreach (array_slice(array_values((array)($m['ids'] ?? [])), 0, 500) as $id) {
      if (!is_string($id) || !preg_match(KENNUNG, $id)) continue;
      if ($summe > 4000000) { $rest[] = $id; continue; }
      $d = @file_get_contents(ablage($id)); if ($d === false) continue;
      $summe += strlen($d); $aus[$id] = base64_encode($d);
    }
    antwort(['d' => (object)$aus, 'rest' => $rest]);
  case 'lege': // [[Kennung, Stand, Daten, erwartete Nummer oder null], …]
    $neu = []; $nicht = [];
    foreach ((array)($m['l'] ?? []) as $e) {
      if (!is_array($e) || !is_string($e[0] ?? null) || !preg_match(KENNUNG, $e[0]) || !is_numeric($e[1] ?? null) || !is_string($e[2] ?? null)) { $nicht[] = ['?', 'anfrage']; continue; }
      [$id, $stand] = [$e[0], $e[1] + 0]; $alt = $v['l'][$id] ?? null;
      if (isset($e[3]) ? ($alt[0] ?? 0) !== $e[3] : ($alt && $alt[1] >= $stand)) { $nicht[] = [$id, 'neuer']; continue; }
      $d = base64_decode($e[2], true); if ($d === false || $d === '' || strlen($d) > GROESSTE) { $nicht[] = [$id, 'groesse']; continue; }
      if (!schreibe(ablage($id), $d)) { $nicht[] = [$id, 'platz']; continue; }
      $v['l'][$id] = [++$v['n'], $stand]; $neu[] = [$id, $v['n'], $stand];
    }
    if ($neu && !schreibe(ORDNER . '/verzeichnis.json', json_encode($v))) antwort(['fehler' => 'platz'], 507);
    antwort(['neu' => $neu, 'nicht' => $nicht, 'marke' => $v['marke']]);
  case 'leeren': // nur die eigenen Dateien der Ablage
    foreach (array_keys($v['l']) as $id) @unlink(ablage($id));
    @unlink(ORDNER . '/verzeichnis.json'); @unlink(ORDNER . '/besitzer'); antwort(['weg' => count($v['l'])]);
}
antwort(['fehler' => 'anfrage'], 400);
