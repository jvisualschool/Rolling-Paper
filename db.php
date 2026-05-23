<?php
// db.php
// 데이터베이스 연결 설정 (GitHub 안전 공유용 코어 로직)

if (file_exists(__DIR__ . '/db.config.php')) {
    // 로컬 또는 서버 수동 설정이 존재할 경우 참조
    require_once __DIR__ . '/db.config.php';
} else {
    // 설정 파일 누락 시의 환경변수(SetEnv) 또는 배포용 기본 폴백 정의
    define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
    define('DB_NAME', getenv('DB_NAME') ?: 'RPAPER');
    define('DB_USER', getenv('DB_USER') ?: 'root');
    define('DB_PASS', getenv('DB_PASS') ?: '');
    define('DB_CHARSET', getenv('DB_CHARSET') ?: 'utf8mb4');
}

$dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
     $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
} catch (\PDOException $e) {
     header('Content-Type: application/json; charset=utf-8');
     echo json_encode([
         'status' => 'error',
         'message' => 'Database connection failed: ' . $e->getMessage()
     ]);
     exit;
}
