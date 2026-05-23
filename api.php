<?php
// api.php
// 롤링페이퍼 백엔드 API (JSON 반환)

require_once 'db.php';

// CORS 설정 및 JSON 응답 설정
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$action = isset($_GET['action']) ? $_GET['action'] : '';

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // 1. 모든 메시지 목록 가져오기
        $stmt = $pdo->query("SELECT * FROM messages ORDER BY created_at ASC");
        $messages = $stmt->fetchAll();
        
        echo json_encode([
            'status' => 'success',
            'data' => $messages
        ]);
        exit;
    } 
    
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // POST 데이터 파싱 (JSON Payload 지원)
        $inputJSON = file_get_contents('php://input');
        $input = json_decode($inputJSON, true);
        
        if (!$input) {
            $input = $_POST;
        }

        if ($action === 'update_position') {
            // 2. 메모 위치 실시간 변경
            $id = isset($input['id']) ? intval($input['id']) : 0;
            $x_pos = isset($input['x_pos']) ? intval($input['x_pos']) : 0;
            $y_pos = isset($input['y_pos']) ? intval($input['y_pos']) : 0;
            
            if ($id <= 0) {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Invalid message ID.'
                ]);
                exit;
            }
            
            $stmt = $pdo->prepare("UPDATE messages SET x_pos = ?, y_pos = ? WHERE id = ?");
            $stmt->execute([$x_pos, $y_pos, $id]);
            
            echo json_encode([
                'status' => 'success',
                'message' => 'Position updated successfully.',
                'data' => [
                    'id' => $id,
                    'x_pos' => $x_pos,
                    'y_pos' => $y_pos
                ]
            ]);
            exit;
        } else {
            // 3. 새로운 메시지 남기기
            $sender = isset($input['sender']) ? trim($input['sender']) : '';
            $content = isset($input['content']) ? trim($input['content']) : '';
            $paper_color = isset($input['paper_color']) ? trim($input['paper_color']) : '#ffffff';
            $font_style = isset($input['font_style']) ? trim($input['font_style']) : 'default';
            $sticker_type = isset($input['sticker_type']) ? trim($input['sticker_type']) : 'none';
            $x_pos = isset($input['x_pos']) ? intval($input['x_pos']) : 0;
            $y_pos = isset($input['y_pos']) ? intval($input['y_pos']) : 0;
            
            if (empty($sender) || empty($content)) {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Sender and content are required.'
                ]);
                exit;
            }
            
            // XSS 방지를 위한 백엔드 HTML 태그 필터링
            $sender = strip_tags($sender);
            $content = strip_tags($content);
            $paper_color = strip_tags($paper_color);
            $font_style = strip_tags($font_style);
            $sticker_type = strip_tags($sticker_type);
            
            $stmt = $pdo->prepare("INSERT INTO messages (sender, content, paper_color, font_style, sticker_type, x_pos, y_pos) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$sender, $content, $paper_color, $font_style, $sticker_type, $x_pos, $y_pos]);
            
            $newId = $pdo->lastInsertId();
            
            echo json_encode([
                'status' => 'success',
                'message' => 'Message saved successfully.',
                'data' => [
                    'id' => $newId,
                    'sender' => $sender,
                    'content' => $content,
                    'paper_color' => $paper_color,
                    'font_style' => $font_style,
                    'sticker_type' => $sticker_type,
                    'x_pos' => $x_pos,
                    'y_pos' => $y_pos,
                    'created_at' => date('Y-m-d H:i:s')
                ]
            ]);
            exit;
        }
    }
    
    // 지원하지 않는 메소드 또는 액션
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid request method or action.'
    ]);
    
} catch (\Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Server Error: ' . $e->getMessage()
    ]);
}
