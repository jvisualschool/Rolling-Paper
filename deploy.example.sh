#!/bin/bash
# deploy.example.sh
# 로컬 개발 파일들을 AWS 서버로 원격 SCP 배포하는 템플릿 스크립트입니다.
# 실제 배포 시에는 이 파일을 복사하여 'deploy.sh'를 생성한 뒤, 본인의 서버 환경 변수를 기입해 사용하십시오.
# (주의: deploy.sh는 절대 GitHub 공개 저장소에 푸시하지 마십시오.)

IP="YOUR_SERVER_IP"                    # 원격 서버 공인 IP를 입력하세요 (예: 15.164.x.x)
ID="YOUR_SSH_USERNAME"                # SSH 접속 아이디를 입력하세요 (예: bitnami, ubuntu)
KEY="PATH_TO_YOUR_PEM_KEY"            # SSH 접속용 .pem 개인키 파일의 로컬 절대 경로를 입력하세요
DEST="SERVER_HTDOCS_DIRECTORY"        # 원격 서버의 배포 대상 웹 루트 디렉토리 경로 (예: /opt/bitnami/apache/htdocs/RPAPER)

echo "=================================================="
echo "🚀 RAPER 롤링페이퍼 웹 애플리케이션 배포를 시작합니다..."
echo "=================================================="

# 전송할 파일 정의
FILES=(
    "index.html"
    "style.css"
    "app.js"
    "db.php"
    "api.php"
    "voxel_cafe_animals.png"
)

# 파일 존재 여부 확인
for file in "${FILES[@]}"; do
    if [ ! -f "$file" ]; then
        echo "❌ 에러: 배포에 필요한 '$file' 파일이 누락되었습니다."
        exit 1
    fi
done

# SCP 전송 수행
echo "📤 파일을 원격 서버($IP)로 안전하게 전송하는 중..."
scp -i "$KEY" -o StrictHostKeyChecking=no index.html style.css app.js db.php api.php voxel_cafe_animals.png "$ID@$IP:$DEST/"

# 결과 확인
if [ $? -eq 0 ]; then
    echo "=================================================="
    echo "🎉 배포가 성공했습니다!"
    echo "=================================================="
else
    echo "❌ 에러: 배포 중 파일 전송 실패가 발생했습니다."
    exit 1
fi
