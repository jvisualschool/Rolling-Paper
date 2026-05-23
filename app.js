// 글로벌 비주얼 에러 리포터 (실서버 런타임 오류 추적용 디버그 배너)
(function() {
    function showErrorBanner(message, source, lineno, colno, error) {
        const errorMsg = `[JS Error] ${message} (${source ? source.split('/').pop() : 'unknown'}:${lineno || 0}:${colno || 0})`;
        console.error(errorMsg, error);
        
        let container = document.getElementById('debug-error-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'debug-error-container';
            container.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:rgba(239, 68, 68, 0.95);color:white;padding:12px;font-family:monospace;font-size:12px;line-height:1.4;box-shadow:0 4px 12px rgba(0,0,0,0.15);backdrop-filter:blur(5px);border-bottom:2px solid #b91c1c;max-height:150px;overflow-y:auto;';
            
            const closeBtn = document.createElement('button');
            closeBtn.textContent = '✕ 닫기';
            closeBtn.style.cssText = 'float:right;background:rgba(0,0,0,0.3);color:white;border:none;padding:2px 8px;border-radius:4px;cursor:pointer;font-size:11px;margin-left:10px;font-weight:bold;';
            closeBtn.onclick = () => container.remove();
            
            container.appendChild(closeBtn);
            
            const title = document.createElement('strong');
            title.textContent = '⚠️ 실시간 런타임 에러 감지: ';
            container.appendChild(title);
            
            const content = document.createElement('span');
            content.id = 'debug-error-content';
            container.appendChild(content);
            
            document.body ? document.body.appendChild(container) : document.documentElement.appendChild(container);
        }
        
        const contentSpan = document.getElementById('debug-error-content');
        if (contentSpan) {
            const line = document.createElement('div');
            line.style.marginTop = '4px';
            line.textContent = errorMsg;
            contentSpan.appendChild(line);
        }
    }

    window.onerror = function(message, source, lineno, colno, error) {
        showErrorBanner(message, source, lineno, colno, error);
        return false; // 콘솔에도 계속 출력되도록 함
    };

    window.onunhandledrejection = function(event) {
        showErrorBanner(event.reason ? event.reason.message || String(event.reason) : 'Promise Rejection', '', 0, 0, event.reason);
    };
})();

// app.js - 롤링페이퍼 백엔드 통신 및 인터랙션 스크립트

// 구형 및 모바일 인앱 브라우저 완벽 대응용 NodeList.prototype.forEach 폴백 (100% 동작 보장)
if (window.NodeList && !window.NodeList.prototype.forEach) {
    window.NodeList.prototype.forEach = Array.prototype.forEach;
}

// 안전한 스토리지 접근 헬퍼 (Safari 프라이빗 모드 및 보안 차단 완벽 예방)
const storageHelper = {
    getItem(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            console.warn('Storage getItem failed, fallback to memory:', e);
            return null;
        }
    },
    setItem(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) {
            console.warn('Storage setItem failed:', e);
        }
    }
};

function runApplication() {
    // -------------------------------------------------------------
    // 1. 전역 상태 및 DOM 엘리먼트 정의
    // -------------------------------------------------------------
    let messages = [];
    let currentSlideIndex = 0;
    const API_URL = 'api.php';
    
    // 테마별 기본 포스트잇 컬러 인덱스 정의 (TDZ 에러 방지를 위해 최상단 선언)
    const themeDefaultColorIndex = {
        park: 1,   // 초록
        ocean: 2,  // 파랑
        desert: 3, // 노랑
        forest: 1, // 초록
        space: 2,  // 파랑
        city: 4    // 주황
    };
    
    // 네비게이션 버튼 및 섹션
    const btnBoardView = document.getElementById('btn-board-view');
    const btnSlideView = document.getElementById('btn-slide-view');
    const btnWriteMessage = document.getElementById('btn-write-message');
    
    const sectionBoard = document.getElementById('section-board');
    const sectionSlider = document.getElementById('section-slider');
    
    // 보드 및 슬라이더 영역
    const paperBoard = document.getElementById('paper-board');
    const sliderTrack = document.getElementById('slider-track');
    const sliderPagination = document.getElementById('slider-pagination');
    const sliderEmpty = document.getElementById('slider-empty');
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const loadingSpinner = document.getElementById('loading-spinner');
    
    // 모달창 제어 엘리먼트
    const modalWrite = document.getElementById('modal-write');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const formMessage = document.getElementById('form-message');
    
    // 스플래시 모달 제어 엘리먼트
    const modalSplash = document.getElementById('modal-splash');
    const btnCloseSplash = document.getElementById('btn-close-splash');
    const chkDontShowToday = document.getElementById('chk-dont-show-today');
    const btnLogoSplash = document.getElementById('btn-logo-splash');
    
    // 감성 테마 가로 스위처 엘리먼트
    const themeOptBtns = document.querySelectorAll('.theme-opt-btn');
    
    // -------------------------------------------------------------
    // 2. 초기화 및 이벤트 바인딩
    // -------------------------------------------------------------
    init();

    function init() {
        // 1. 데이터 로드 (API 장애 격리)
        try {
            fetchMessages();
        } catch (e) {
            console.error('Initialization Error (fetchMessages):', e);
        }

        // 2. 테마 초기 로드 및 이벤트 바인딩 (로컬스토리지 장애 격리)
        try {
            setupThemeSwitcher();
        } catch (e) {
            console.error('Initialization Error (setupThemeSwitcher):', e);
        }

        // 3. 뷰 전환 이벤트 (이벤트 리스너 장애 격리)
        try {
            if (btnBoardView) btnBoardView.addEventListener('click', () => switchView('board'));
            if (btnSlideView) btnSlideView.addEventListener('click', () => switchView('slide'));
        } catch (e) {
            console.error('Initialization Error (switchView listeners):', e);
        }
        
        // 4. 모달 제어 이벤트
        try {
            if (btnWriteMessage) btnWriteMessage.addEventListener('click', openModal);
            if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
            if (modalWrite) {
                modalWrite.addEventListener('click', (e) => {
                    if (e.target === modalWrite) closeModal();
                });
            }
        } catch (e) {
            console.error('Initialization Error (modal listeners):', e);
        }
        
        // 5. 슬라이더 제어 이벤트
        try {
            if (btnPrev) btnPrev.addEventListener('click', prevSlide);
            if (btnNext) btnNext.addEventListener('click', nextSlide);
        } catch (e) {
            console.error('Initialization Error (slider listeners):', e);
        }
        
        // 6. 폼 입력 요소 선택형 인터랙션
        try {
            setupFormPickers();
        } catch (e) {
            console.error('Initialization Error (setupFormPickers):', e);
        }
        
        // 7. 폼 제출 이벤트
        try {
            if (formMessage) formMessage.addEventListener('submit', handleFormSubmit);
        } catch (e) {
            console.error('Initialization Error (form submit listener):', e);
        }

        // 8. 창 크기 변경 시 메모 바운더리 조정
        try {
            window.addEventListener('resize', debounce(repositionOutOfBoundsCards, 300));
        } catch (e) {
            console.error('Initialization Error (resize listener):', e);
        }

        // 9. Lucide 아이콘 지능형 초기 폴백 렌더링
        try {
            initializeLucideIcons();
        } catch (e) {
            console.error('Initialization Error (initializeLucideIcons):', e);
        }

        // 10. 스플래시 웰컴 모달 초기화 (하루 안 보기 연동)
        try {
            setupSplashModal();
        } catch (e) {
            console.error('Initialization Error (setupSplashModal):', e);
        }

        // 11. 로고 아이콘 클릭 시 스플래시 모달 강제 오픈 이벤트 바인딩
        try {
            if (btnLogoSplash) {
                btnLogoSplash.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (modalSplash) {
                        modalSplash.classList.add('active');
                        document.body.style.overflow = 'hidden'; // 스크롤 락
                    }
                });
            }
        } catch (e) {
            console.error('Initialization Error (logoIconBtn listener):', e);
        }
    }

    // Lucide CDN 로딩 지연 방지용 감시 마운트 함수
    function initializeLucideIcons() {
        if (window.lucide) {
            lucide.createIcons();
            return;
        }
        let checkInterval = setInterval(() => {
            if (window.lucide) {
                lucide.createIcons();
                clearInterval(checkInterval);
            }
        }, 50);
        // 3초 후 안전을 위해 감시 해제
        setTimeout(() => clearInterval(checkInterval), 3000);
    }

    // 스플래시 모달 동작 로직 (이벤트 바인딩만 수행)
    function setupSplashModal() {
        if (!modalSplash || !btnCloseSplash) return;

        // 닫기 버튼 클릭 시
        btnCloseSplash.addEventListener('click', () => {
            modalSplash.classList.remove('active');
            document.body.style.overflow = ''; // 스크롤 락 해제
        });

        // 바깥 어두운 영역 클릭 시도 닫기
        modalSplash.addEventListener('click', (e) => {
            if (e.target === modalSplash) {
                modalSplash.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }

    // -------------------------------------------------------------
    // 2.5 감성 테마 전환 제어 로직 (로컬 스토리지 연동)
    // -------------------------------------------------------------
    function setupThemeSwitcher() {
        // 이전 테마 로드
        const themeList = ['park', 'ocean', 'desert', 'forest', 'space', 'city'];
        let savedTheme = storageHelper.getItem('rolling-theme') || 'park';
        if (!themeList.includes(savedTheme)) {
            savedTheme = 'park';
        }
        setTheme(savedTheme);

        // 각 테마 버튼 클릭 및 터치 시 실시간 전환 (원터치 가로 바 배열)
        Array.from(themeOptBtns).forEach(btn => {
            const handleThemeChange = function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const targetTheme = btn.getAttribute('data-theme') || btn.dataset.theme;
                console.log('Theme change handler triggered. Theme:', targetTheme);
                if (targetTheme) {
                    setTheme(targetTheme);
                }
            };

            // 터치와 마우스 클릭 모두 안전 바인딩 (중복 호출 및 터치 씹힘 원천 해결)
            btn.addEventListener('click', handleThemeChange);
            btn.addEventListener('touchend', handleThemeChange, { passive: false });
        });
    }

    function setTheme(theme) {
        console.log('setTheme executed with:', theme);
        const themeList = ['park', 'ocean', 'desert', 'forest', 'space', 'city'];
        if (!themeList.includes(theme)) {
            theme = 'park';
        }

        // body 및 html에 테마 클래스 추가
        const themes = ['theme-park', 'theme-ocean', 'theme-desert', 'theme-forest', 'theme-space', 'theme-city'];
        themes.forEach(t => {
            document.body.classList.remove(t);
            document.documentElement.classList.remove(t);
        });
        document.body.classList.add(`theme-${theme}`);
        document.documentElement.classList.add(`theme-${theme}`);

        // 로컬 스토리지 저장
        storageHelper.setItem('rolling-theme', theme);

        // 가로 바 내부 버튼 액티브 상태 변경
        Array.from(themeOptBtns).forEach(btn => {
            const btnTheme = btn.getAttribute('data-theme') || btn.dataset.theme;
            if (btnTheme === theme) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 테마에 알맞게 기본 선택 폼 배경색을 스마트 변환!
        updateFormDefaultColor(theme);

        // 테마 변경 완료 안내 알림
        const koreanThemeNames = {
            park: '🏞️ 공원',
            ocean: '🌊 바다',
            desert: '🏜️ 사막',
            forest: '🌳 숲',
            space: '🌌 우주',
            city: '🏙️ 도시'
        };
        showToast(`${koreanThemeNames[theme] || theme} 테마로 변경되었습니다!`);
    }


    function updateFormDefaultColor(theme) {
        const defaultColorIdx = themeDefaultColorIndex[theme] !== undefined ? themeDefaultColorIndex[theme] : 0;
        const colorOptions = document.querySelectorAll('.color-option');
        
        colorOptions.forEach((opt, idx) => {
            const radioInput = opt.querySelector('input[type="radio"]');
            if (idx === defaultColorIdx) {
                opt.classList.add('active');
                if (radioInput) radioInput.checked = true;
            } else {
                opt.classList.remove('active');
                if (radioInput) radioInput.checked = false;
            }
        });
    }

    // -------------------------------------------------------------
    // 3. 뷰 전환 제어
    // -------------------------------------------------------------
    function switchView(view) {
        if (view === 'board') {
            btnBoardView.classList.add('active');
            btnSlideView.classList.remove('active');
            sectionBoard.classList.add('active');
            sectionSlider.classList.remove('active');
        } else {
            btnBoardView.classList.remove('active');
            btnSlideView.classList.add('active');
            sectionBoard.classList.remove('active');
            sectionSlider.classList.add('active');
            renderSlider();
        }
    }

    // -------------------------------------------------------------
    // 4. 모달 및 폼 인터랙션
    // -------------------------------------------------------------
    function openModal() {
        modalWrite.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modalWrite.classList.remove('active');
        document.body.style.overflow = '';
        formMessage.reset();
        
        // 옵션 초기 클래스 복구
        resetOptionPickers();
    }

    function setupFormPickers() {
        // 1. 색상 선택기
        const colorOptions = document.querySelectorAll('.color-option');
        colorOptions.forEach(opt => {
            opt.addEventListener('click', function() {
                colorOptions.forEach(o => o.classList.remove('active'));
                this.classList.add('active');
            });
        });

        // 2. 폰트 선택기
        const fontOptions = document.querySelectorAll('.font-option');
        fontOptions.forEach(opt => {
            opt.addEventListener('click', function() {
                fontOptions.forEach(o => o.classList.remove('active'));
                this.classList.add('active');
            });
        });

        // 3. 스티커 선택기
        const stickerOptions = document.querySelectorAll('.sticker-option');
        stickerOptions.forEach(opt => {
            opt.addEventListener('click', function() {
                stickerOptions.forEach(o => o.classList.remove('active'));
                this.classList.add('active');
            });
        });

        // 4. 이모지 퀵 픽커 제어 (커서 위치 자동 삽입 및 포커스 유지)
        const emojiBtns = document.querySelectorAll('.emoji-btn');
        const contentInput = document.getElementById('content-input');
        
        emojiBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const emoji = this.dataset.emoji;
                
                // 커서 위치 구해서 그 자리에 이모지 삽입
                const startPos = contentInput.selectionStart;
                const endPos = contentInput.selectionEnd;
                const text = contentInput.value;
                
                const newText = text.substring(0, startPos) + emoji + text.substring(endPos);
                contentInput.value = newText;
                
                // 커서 위치를 삽입된 이모지 바로 뒤로 보정
                const newCursorPos = startPos + emoji.length;
                contentInput.setSelectionRange(newCursorPos, newCursorPos);
                
                // 텍스트 상자에 포커싱 유지
                contentInput.focus();
            });
        });
    }

    function resetOptionPickers() {
        // 현재 선택된 테마에 맞춰 포스트잇 색상 리셋
        const activeTheme = storageHelper.getItem('rolling-theme') || 'park';
        updateFormDefaultColor(activeTheme);

        // 폰트 디폴트 복구
        document.querySelectorAll('.font-option').forEach((opt, idx) => {
            if (idx === 0) opt.classList.add('active');
            else opt.classList.remove('active');
        });
        
        // 스티커 디폴트 복구
        document.querySelectorAll('.sticker-option').forEach((opt, idx) => {
            if (idx === 0) opt.classList.add('active');
            else opt.classList.remove('active');
        });
    }

    // -------------------------------------------------------------
    // 5. 백엔드 API 연동
    // -------------------------------------------------------------
    
    // 5-1. 메시지 전체 목록 가져오기
    async function fetchMessages() {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const text = await response.text();
            let result;
            try {
                result = JSON.parse(text);
            } catch (jsonErr) {
                console.error('JSON Parse Error. Server returned:', text);
                throw new Error('API 응답을 해석할 수 없습니다 (Invalid JSON).');
            }
            
            if (result && result.status === 'success') {
                messages = Array.isArray(result.data) ? result.data : [];
                renderBoard();
                renderSlider();
            } else {
                console.error('Failed to load messages:', result ? result.message : 'Unknown response');
                showToast('메시지를 불러오는 데 실패했습니다.');
            }
        } catch (error) {
            console.error('API Error:', error);
            showToast('데이터 로딩 중 네트워크 오류가 발생했습니다.');
        } finally {
            if (loadingSpinner) {
                loadingSpinner.style.display = 'none';
            }
        }
    }

    // 5-2. 메시지 등록
    async function handleFormSubmit(e) {
        e.preventDefault();
        
        const senderVal = document.getElementById('sender-input').value.trim();
        const contentVal = document.getElementById('content-input').value.trim();
        
        if (!senderVal || !contentVal) {
            showToast('보내는 이와 메시지 내용을 입력해주세요.');
            return;
        }

        // 선택된 디자인 옵션 값 획득
        const paperColorVal = document.querySelector('input[name="paper_color"]:checked').value;
        const fontStyleVal = document.querySelector('input[name="font_style"]:checked').value;
        const stickerTypeVal = document.querySelector('input[name="sticker_type"]:checked').value;

        // 보드 내 무작위 배치 좌표 생성
        const coords = getRandomPosition(200, 200); // 메모 가로/세로 크기 대략 200px
        
        const payload = {
            sender: senderVal,
            content: contentVal,
            paper_color: paperColorVal,
            font_style: fontStyleVal,
            sticker_type: stickerTypeVal,
            x_pos: coords.x,
            y_pos: coords.y
        };

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            
            if (result.status === 'success') {
                const newMsg = result.data;
                messages.push(newMsg);
                
                // 모드에 맞춰 즉시 렌더링 추가
                addCardToBoard(newMsg);
                closeModal();
                showToast('메시지가 성공적으로 붙었습니다!');
                
                // 슬라이더 데이터 갱신
                if (messages.length === 1) {
                    renderSlider();
                } else {
                    currentSlideIndex = messages.length - 1;
                    renderSlider();
                }
            } else {
                showToast('저장에 실패했습니다: ' + result.message);
            }
        } catch (error) {
            console.error('API Post Error:', error);
            showToast('네트워크 오류로 메시지를 저장하지 못했습니다.');
        }
    }

    // 5-3. 좌표 실시간 업데이트
    async function updateCardPosition(id, x, y) {
        try {
            await fetch(`${API_URL}?action=update_position`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, x_pos: x, y_pos: y })
            });
            
            // 전역 배열 상태값도 갱신
            const msgIdx = messages.findIndex(m => m.id == id);
            if (msgIdx !== -1) {
                messages[msgIdx].x_pos = x;
                messages[msgIdx].y_pos = y;
            }
        } catch (error) {
            console.error('Failed to update position on server:', error);
        }
    }

    // -------------------------------------------------------------
    // 6. 보드(Board View) 렌더링 및 드래그앤드롭 구현
    // -------------------------------------------------------------
    function renderBoard() {
        // 기존의 카드를 모두 제거하되, 로딩 바와 가이드 지침은 놔두기
        const cards = paperBoard.querySelectorAll('.message-card');
        cards.forEach(c => c.remove());
        
        if (messages.length === 0) {
            return;
        }

        messages.forEach(msg => {
            addCardToBoard(msg);
        });
    }

    function addCardToBoard(msg) {
        const card = document.createElement('div');
        card.className = `message-card font-style-${msg.font_style}`;
        card.style.backgroundColor = msg.paper_color;
        card.dataset.id = msg.id;

        // 드래그 좌표 설정 (0, 0일 경우 최초 무작위 배치 수행)
        let x = parseInt(msg.x_pos);
        let y = parseInt(msg.y_pos);
        if (x === 0 && y === 0) {
            const randomCoord = getRandomPosition(200, 200);
            x = randomCoord.x;
            y = randomCoord.y;
            // 최초 배치된 무작위 좌표 서버 동기화
            updateCardPosition(msg.id, x, y);
        }

        card.style.left = `${x}px`;
        card.style.top = `${y}px`;

        // 내추럴 룩을 위해 비스듬한 랜덤 회전 효과 주기
        const rot = getRandomRotation();
        card.style.transform = `rotate(${rot}deg)`;
        card.dataset.rotation = rot; // 원본 회전각 저장

        // 스티커 데코 렌더링
        let decorationHTML = '';
        if (msg.sticker_type === 'none') {
            decorationHTML = '<div class="card-pin"></div>';
        } else {
            let stickerIcon = '';
            if (msg.sticker_type === 'heart') stickerIcon = '<i data-lucide="heart" style="color: #ff4a68; fill: #ff4a68; width: 22px; height: 22px;"></i>';
            else if (msg.sticker_type === 'star') stickerIcon = '<i data-lucide="star" style="color: #ffcc00; fill: #ffcc00; width: 22px; height: 22px;"></i>';
            else if (msg.sticker_type === 'cake') stickerIcon = '<i data-lucide="cake" style="color: #ff8dfd; fill: #ff8dfd; width: 22px; height: 22px;"></i>';
            else if (msg.sticker_type === 'clover') stickerIcon = '<i data-lucide="clover" style="color: #2bdc72; fill: #2bdc72; width: 22px; height: 22px;"></i>';
            decorationHTML = `<div class="card-sticker">${stickerIcon}</div>`;
        }

        // 한국 날짜 포맷
        const dateStr = formatDate(msg.created_at);

        card.innerHTML = `
            ${decorationHTML}
            <div class="card-header-inner">
                <span class="card-sender">To. ${escapeHTML(msg.sender)}</span>
                <span class="card-date">${dateStr}</span>
            </div>
            <div class="card-body">
                ${escapeHTML(msg.content).replace(/\n/g, '<br>')}
            </div>
        `;

        // 드래그 기능 바인딩
        makeDraggable(card);
        
        paperBoard.appendChild(card);
        
        // 동적 Lucide 아이콘 지능형 활성화
        initializeLucideIcons();
    }

    // -------------------------------------------------------------
    // 7. 입체감 넘치는 드래그 앤 드롭 로직 (Vanilla JS)
    // -------------------------------------------------------------
    function makeDraggable(el) {
        let startX, startY, initialLeft, initialTop;
        let isDragging = false;

        // 마우스 다운
        el.addEventListener('mousedown', dragStart);
        // 터치 다운 (모바일 터치 완벽 호환)
        el.addEventListener('touchstart', dragStart, { passive: false });

        function dragStart(e) {
            // 버튼이나 인풋 클릭 시 드래그 방지
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
            
            isDragging = true;
            el.classList.add('dragging');

            // z-index 최상위로 올리기
            const allCards = paperBoard.querySelectorAll('.message-card');
            allCards.forEach(c => c.style.zIndex = 1);
            el.style.zIndex = 999;

            const clientX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
            const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;

            startX = clientX;
            startY = clientY;
            initialLeft = parseInt(el.style.left) || 0;
            initialTop = parseInt(el.style.top) || 0;

            if (e.type === 'mousedown') {
                document.addEventListener('mousemove', dragMove);
                document.addEventListener('mouseup', dragEnd);
            } else {
                document.addEventListener('touchmove', dragMove, { passive: false });
                document.addEventListener('touchend', dragEnd);
            }

            e.preventDefault();
        }

        function dragMove(e) {
            if (!isDragging) return;

            const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
            const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;

            const dx = clientX - startX;
            const dy = clientY - startY;

            let newLeft = initialLeft + dx;
            let newTop = initialTop + dy;

            // 보드 칠판 영역 바운더리 체크 (밖으로 탈출 방지)
            const boardRect = paperBoard.getBoundingClientRect();
            const cardRect = el.getBoundingClientRect();

            const minLeft = 10;
            const maxLeft = boardRect.width - cardRect.width - 10;
            const minTop = 10;
            const maxTop = boardRect.height - cardRect.height - 10;

            if (newLeft < minLeft) newLeft = minLeft;
            if (newLeft > maxLeft) newLeft = maxLeft;
            if (newTop < minTop) newTop = minTop;
            if (newTop > maxTop) newTop = maxTop;

            el.style.left = `${newLeft}px`;
            el.style.top = `${newTop}px`;

            e.preventDefault();
        }

        function dragEnd() {
            if (!isDragging) return;
            isDragging = false;
            el.classList.remove('dragging');

            // 원래 각도 회전 복구
            const rot = el.dataset.rotation || '0';
            el.style.transform = `rotate(${rot}deg)`;

            const finalLeft = parseInt(el.style.left) || 0;
            const finalTop = parseInt(el.style.top) || 0;

            // 변경된 좌표를 백엔드 서버에 즉시 업데이트
            updateCardPosition(el.dataset.id, finalLeft, finalTop);

            document.removeEventListener('mousemove', dragMove);
            document.removeEventListener('mouseup', dragEnd);
            document.removeEventListener('touchmove', dragMove);
            document.removeEventListener('touchend', dragEnd);
        }
    }

    // -------------------------------------------------------------
    // 8. 펼쳐보기 (Detail Slider View) 렌더링
    // -------------------------------------------------------------
    function renderSlider() {
        sliderTrack.innerHTML = '';
        if (sliderPagination) sliderPagination.innerHTML = '';
        
        if (messages.length === 0) {
            if (sliderEmpty) sliderEmpty.classList.remove('hidden');
            if (btnPrev) btnPrev.style.display = 'none';
            if (btnNext) btnNext.style.display = 'none';
            return;
        }

        if (sliderEmpty) sliderEmpty.classList.add('hidden');
        if (btnPrev) btnPrev.style.display = 'none'; // 그리드뷰에서는 슬라이드 버튼 강제 숨김
        if (btnNext) btnNext.style.display = 'none';

        // 카드 렌더링 (바둑판 4열 그리드에 30개 카드 전체 병렬 생성)
        messages.forEach((msg, idx) => {
            const slide = document.createElement('div');
            slide.className = `slide-card font-style-${msg.font_style}`;
            slide.style.backgroundColor = msg.paper_color;

            // 데코 스티커 렌더링 (그리드 카드에 알맞은 콤팩트 크기)
            let decorationHTML = '';
            if (msg.sticker_type === 'none') {
                decorationHTML = '<div class="card-pin"></div>';
            } else {
                let stickerIcon = '';
                if (msg.sticker_type === 'heart') stickerIcon = '<i data-lucide="heart" style="color: #ff4a68; fill: #ff4a68; width: 32px; height: 32px;"></i>';
                else if (msg.sticker_type === 'star') stickerIcon = '<i data-lucide="star" style="color: #ffcc00; fill: #ffcc00; width: 32px; height: 32px;"></i>';
                else if (msg.sticker_type === 'cake') stickerIcon = '<i data-lucide="cake" style="color: #ff8dfd; fill: #ff8dfd; width: 32px; height: 32px;"></i>';
                else if (msg.sticker_type === 'clover') stickerIcon = '<i data-lucide="clover" style="color: #2bdc72; fill: #2bdc72; width: 32px; height: 32px;"></i>';
                decorationHTML = `<div class="card-sticker">${stickerIcon}</div>`;
            }

            const dateStr = formatDate(msg.created_at);

            slide.innerHTML = `
                ${decorationHTML}
                <div class="card-header-inner">
                    <span class="card-sender">To. ${escapeHTML(msg.sender)}</span>
                    <span class="card-date">${dateStr}</span>
                </div>
                <div class="card-body">
                    ${escapeHTML(msg.content).replace(/\n/g, '<br>')}
                </div>
            `;
            sliderTrack.appendChild(slide);
        });
        
        // 동적 Lucide 아이콘 활성화
        initializeLucideIcons();
    }

    function updateSliderPosition() {
        if (!sliderTrack) return;
        
        const slides = sliderTrack.querySelectorAll('.slide-card');
        slides.forEach((slide, idx) => {
            if (idx === currentSlideIndex) {
                slide.classList.add('active-slide');
            } else {
                slide.classList.remove('active-slide');
            }
        });

        // 4열 바둑판 그리드 레이아웃 체제에서는 수평 이동이 불필요하므로 transform 차단
        sliderTrack.style.transform = 'none';

        // 페이지 도트 활성화 상태 조절 (안전하게 Null 체크 수행하여 TypeError 원천 배제)
        if (sliderPagination) {
            const dots = sliderPagination.querySelectorAll('.pagination-dot');
            dots.forEach((dot, idx) => {
                if (idx === currentSlideIndex) {
                    dot.classList.add('active');
                } else {
                    dot.classList.remove('active');
                }
            });
        }
    }

    function prevSlide() {
        if (messages.length === 0) return;
        currentSlideIndex = (currentSlideIndex === 0) ? messages.length - 1 : currentSlideIndex - 1;
        updateSliderPosition();
    }

    function nextSlide() {
        if (messages.length === 0) return;
        currentSlideIndex = (currentSlideIndex === messages.length - 1) ? 0 : currentSlideIndex + 1;
        updateSliderPosition();
    }

    function goToSlide(index) {
        currentSlideIndex = index;
        updateSliderPosition();
    }

    // -------------------------------------------------------------
    // 9. 유틸리티 함수 (헬퍼)
    // -------------------------------------------------------------
    
    // 무작위 회전 각도
    function getRandomRotation() {
        return (Math.random() * 10 - 5).toFixed(1); // -5deg ~ +5deg
    }

    // 칠판 보드 내에서의 무작위 배치 좌표 (안 겹치게 하기 위해 화면 내에서 넓게 고루 매핑)
    function getRandomPosition(cardWidth, cardHeight) {
        const boardRect = paperBoard.getBoundingClientRect();
        const width = boardRect.width || window.innerWidth - 60;
        const height = boardRect.height || 600;

        const pad = 20;
        const maxX = width - cardWidth - pad;
        const maxY = height - cardHeight - pad;

        const x = Math.floor(Math.random() * (maxX - pad) + pad);
        const y = Math.floor(Math.random() * (maxY - pad) + pad);

        return { x: x > 0 ? x : pad, y: y > 0 ? y : pad };
    }

    // 화면 해상도가 달라졌을 때 칠판 밖으로 탈출한 카드 강제 집어넣기
    function repositionOutOfBoundsCards() {
        if (btnBoardView.classList.contains('active')) {
            const cards = paperBoard.querySelectorAll('.message-card');
            const boardRect = paperBoard.getBoundingClientRect();

            cards.forEach(card => {
                const cardRect = card.getBoundingClientRect();
                let left = parseInt(card.style.left) || 0;
                let top = parseInt(card.style.top) || 0;

                let isModified = false;

                if (left + cardRect.width > boardRect.width) {
                    left = boardRect.width - cardRect.width - 20;
                    isModified = true;
                }
                if (top + cardRect.height > boardRect.height) {
                    top = boardRect.height - cardRect.height - 20;
                    isModified = true;
                }
                if (left < 10) {
                    left = 10;
                    isModified = true;
                }
                if (top < 10) {
                    top = 10;
                    isModified = true;
                }

                if (isModified) {
                    card.style.left = `${left}px`;
                    card.style.top = `${top}px`;
                    updateCardPosition(card.dataset.id, left, top);
                }
            });
        } else {
            // 슬라이더 뷰인 경우 레이아웃 오프셋 재계산
            updateSliderPosition();
        }
    }

    // XSS 탈출 헬퍼
    function escapeHTML(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // 날짜 포맷 (YY.MM.DD HH:MM)
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr.replace(/-/g, '/')); // 크로스브라우징 대응
        if (isNaN(d.getTime())) return dateStr;
        const yy = String(d.getFullYear()).slice(-2);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        return `${yy}.${mm}.${dd} ${hh}:${min}`;
    }

    // 토스트 알림 기능
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast-notification glass-panel';
        toast.style.cssText = `
            position: fixed;
            bottom: 30px;
            left: 50%;
            transform: translate(-50%, 50px);
            padding: 0.8rem 1.8rem;
            border-radius: 50px;
            color: #fff;
            font-size: 0.92rem;
            font-weight: 600;
            z-index: 1100;
            opacity: 0;
            box-shadow: 0 10px 25px rgba(0,0,0,0.3);
            border: 1px solid rgba(255,255,255,0.15);
            background: rgba(123, 44, 191, 0.9);
            transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s;
            pointer-events: none;
            text-align: center;
        `;
        toast.innerText = message;
        document.body.appendChild(toast);

        // 페이드인
        setTimeout(() => {
            toast.style.transform = 'translate(-50%, 0)';
            toast.style.opacity = '1';
        }, 50);

        // 페이드아웃 및 파괴
        setTimeout(() => {
            toast.style.transform = 'translate(-50%, 50px)';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 400);
        }, 2800);
    }

    // 디바운스 헬퍼
    function debounce(func, wait) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }
}

// 하이브리드 및 모바일 인앱 브라우저 완벽 대응 지능형 즉시 실행 구동 구조
if (document.readyState !== 'loading') {
    runApplication();
} else {
    document.addEventListener('DOMContentLoaded', runApplication);
}
