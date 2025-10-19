<?php
// LWS deployment config — edit these constants on your host
const DB_HOST = 'localhost';
const DB_NAME = 'green2525181';
const DB_USER = 'green2525181';
const DB_PASS = 'A2v7p9u2Y4B9@';
const APP_URL = 'https://api.green-trash.com';
const UPLOAD_DIR = __DIR__ . '/uploads';
const UPLOAD_URL = APP_URL . '/backend-php/uploads';
const CORS_ORIGIN = 'https://app.green-trash.com'; // set to your frontend origin in production
const TOKEN_TTL_MINUTES = 60 * 24 * 7; // 7 days

if (!is_dir(UPLOAD_DIR)) { @mkdir(UPLOAD_DIR, 0755, true); }

function pdo(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  $dsn = 'mysql:host='.DB_HOST.';dbname='.DB_NAME.';charset=utf8mb4';
  $pdo = new PDO($dsn, DB_USER, DB_PASS, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
  return $pdo;
}

function cors() {
  header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
  header('Access-Control-Allow-Credentials: true');
  header('Access-Control-Allow-Headers: Content-Type, Authorization');
  header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
}

function json($data, int $status = 200) {
  http_response_code($status);
  header('Content-Type: application/json');
  echo json_encode($data);
  exit;
}

function random_token(int $len = 32): string {
  return bin2hex(random_bytes($len));
}

function auth_user(): ?array {
  $hdr = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
  if (stripos($hdr, 'Bearer ') !== 0) return null;
  $token = trim(substr($hdr, 7));
  if (!$token) return null;
  $stmt = pdo()->prepare('SELECT s.*, u.id as user_id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires_at > NOW()');
  $stmt->execute([$token]);
  $row = $stmt->fetch();
  return $row ?: null;
}

function require_admin() {
  $u = auth_user();
  if (!$u || ($u['role'] ?? 'user') !== 'admin') json(['error'=>'forbidden'], 403);
  return $u;
}
