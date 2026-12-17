<?php
// ============================================================
// GIT QUEST — minimal local backend
// Two jobs only:
//   1) act as an authoritative clock for the 60-minute timer
//   2) write the finished run's log to /save on this machine
// No database needed — everything is a small file on disk.
// ============================================================

header("Content-Type: application/json");

$saveDir = __DIR__ . "/save";
if (!is_dir($saveDir)) {
  mkdir($saveDir, 0777, true);
}

session_start();
$action = $_GET["action"] ?? "";

if ($action === "init") {
  // First call establishes the server's own start timestamp for this
  // session, so the timer can't be rewound by editing client JS.
  if (!isset($_SESSION["gitquest_start"])) {
    $_SESSION["gitquest_start"] = time();
  }
  echo json_encode([
    "start" => $_SESSION["gitquest_start"],
    "limit" => 3600,
  ]);
  exit;
}

if ($action === "check") {
  $start = $_SESSION["gitquest_start"] ?? time();
  $elapsed = time() - $start;
  echo json_encode([
    "elapsed" => $elapsed,
    "remaining" => max(0, 3600 - $elapsed),
  ]);
  exit;
}

if ($action === "reset") {
  unset($_SESSION["gitquest_start"]);
  echo json_encode(["ok" => true]);
  exit;
}

if ($action === "save") {
  $raw = file_get_contents("php://input");
  $data = json_decode($raw, true);
  if ($data === null) {
    http_response_code(400);
    echo json_encode(["ok" => false, "error" => "invalid json"]);
    exit;
  }

  // Identify the student, if a name was set via ?student= at launch,
  // otherwise just timestamp the file.
  $student = isset($_GET["student"]) ? preg_replace('/[^a-zA-Z0-9_\-]/', '', $_GET["student"]) : "player";
  $ts = date("Ymd_His");
  $filename = "{$saveDir}/gitquest_{$student}_{$ts}.json";

  file_put_contents($filename, json_encode($data, JSON_PRETTY_PRINT));

  echo json_encode(["ok" => true, "saved_as" => basename($filename)]);
  exit;
}

http_response_code(400);
echo json_encode(["ok" => false, "error" => "unknown action"]);
