// 簡化版的繪本資料設定 (Convention Over Configuration)
// 只要把影片和音效依照命名慣例 (例如 page1_idle.mp4) 放在 assets 資料夾下，就不需要手動輸入路徑。
const storyPages = [
    {
        text: "從前從前，在一個神奇的魔法森林裡...",
        hitbox: { left: 50, top: 50, width: 25, height: 40 }
    },
    {
        text: "小主角開心地跳了起來，試圖抓住星星。",
        hitbox: { left: 60, top: 55, width: 20, height: 35 }
    }
];

// 程式自動生成完整的 bookData 路徑，減少手寫負擔
const bookData = storyPages.map((page, index) => {
    const pageNum = index + 1;
    return {
        id: pageNum,
        text: page.text,
        idleVideo: `assets/page${pageNum}_idle.mp4`,
        actionVideo: `assets/page${pageNum}_action.mp4`,
        transitionOut: `assets/page${pageNum}_disassemble.mp4`,
        transitionIn: `assets/page${pageNum}_assemble.mp4`,
        audio: `assets/page${pageNum}.mp3`,
        hitbox: page.hitbox
    };
});

let currentPageIndex = 0;
let isTransitioning = false;
let userHasInteracted = false; // 瀏覽器自動播放限制，必須等使用者點擊才能發出聲音

// 獲取 DOM 元素
const idleVideo = document.getElementById('idle-video');
const actionVideo = document.getElementById('action-video');
const transitionVideo = document.getElementById('transition-video');
const storyAudio = document.getElementById('story-audio');
const pageText = document.getElementById('page-text');
const hitbox = document.getElementById('character-hitbox');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const startBtn = document.getElementById('start-btn');

// 初始化第一頁 (但不播放聲音)
function initPage() {
    loadPageData(currentPageIndex, false);
    updateButtons();
}

// 解鎖瀏覽器音效限制
startBtn.addEventListener('click', () => {
    userHasInteracted = true;
    startBtn.style.display = 'none';
    
    // 開始播放聲音
    const page = bookData[currentPageIndex];
    if (page.audio) {
        storyAudio.play().catch(e => console.log("Audio play failed:", e));
    }
});

// 載入指定頁面的資料
function loadPageData(index, playAudio = true) {
    const page = bookData[index];
    
    // 更新文字
    pageText.textContent = page.text;
    
    // 更新影片素材
    idleVideo.src = page.idleVideo;
    actionVideo.src = page.actionVideo;
    
    // 動態更新主角感應區 (Hitbox) 的位置與大小
    hitbox.style.left = `${page.hitbox.left}%`;
    hitbox.style.top = `${page.hitbox.top}%`;
    hitbox.style.width = `${page.hitbox.width}vw`;
    hitbox.style.height = `${page.hitbox.height}vh`;

    // 播放循環常態影片
    idleVideo.play().catch(e => console.log("Video autoplay prevented"));
    
    if (playAudio && userHasInteracted && page.audio) {
        storyAudio.src = page.audio;
        storyAudio.play().catch(e => console.log("Audio autoplay prevented"));
    }
}

// 互動：點擊主角
hitbox.addEventListener('click', () => {
    if (isTransitioning) return;
    
    console.log("主角被點擊！開始播放特殊動畫...");
    
    // 隱藏常態影片，顯示特殊動畫影片
    idleVideo.classList.remove('visible');
    idleVideo.classList.add('hidden');
    
    actionVideo.classList.remove('hidden');
    actionVideo.classList.add('visible');
    
    // 從頭播放特殊動畫
    actionVideo.currentTime = 0;
    actionVideo.play();
    
    // 可以考慮在這裡加入點擊音效
});

// 當特殊動畫播完時，自動切換回常態循環影片
actionVideo.addEventListener('ended', () => {
    actionVideo.classList.remove('visible');
    actionVideo.classList.add('hidden');
    
    idleVideo.classList.remove('hidden');
    idleVideo.classList.add('visible');
    idleVideo.play();
});

// 導覽列：上一頁 / 下一頁
nextBtn.addEventListener('click', () => turnPage(1));
prevBtn.addEventListener('click', () => turnPage(-1));

function turnPage(direction) {
    if (isTransitioning) return;
    
    const newIndex = currentPageIndex + direction;
    if (newIndex < 0 || newIndex >= bookData.length) return;
    
    isTransitioning = true;
    const currentPage = bookData[currentPageIndex];
    const nextPage = bookData[newIndex];
    
    // 【步驟一】播放目前的 Scrapbook 解構轉場影片
    transitionVideo.src = currentPage.transitionOut;
    transitionVideo.classList.remove('hidden');
    transitionVideo.classList.add('visible');
    transitionVideo.play();
    
    // 同時暫停原本的背景與聲音，並隱藏 UI
    idleVideo.pause();
    storyAudio.pause();
    pageText.style.opacity = 0;
    hitbox.style.display = 'none';

    // 等解構影片播完 (畫面變全白)
    transitionVideo.onended = () => {
        // 【步驟二】偷換底層素材為下一頁
        currentPageIndex = newIndex;
        updateButtons();
        
        // 播放下一頁的 Scrapbook 組合影片
        transitionVideo.src = nextPage.transitionIn;
        transitionVideo.play();
        
        // 等組合影片播完 (新場景浮現)
        transitionVideo.onended = () => {
            // 【步驟三】隱藏轉場，恢復 UI，開始播放下一頁
            transitionVideo.classList.remove('visible');
            transitionVideo.classList.add('hidden');
            
            pageText.style.opacity = 1;
            hitbox.style.display = 'block';
            
            loadPageData(currentPageIndex, true);
            isTransitioning = false;
        };
    };
}

function updateButtons() {
    prevBtn.disabled = currentPageIndex === 0;
    nextBtn.disabled = currentPageIndex === bookData.length - 1;
}

// 啟動繪本
document.addEventListener('DOMContentLoaded', initPage);

// ==========================================
// 開發者工具：Hitbox 視覺化編輯器 (Shift + E)
// ==========================================
let isEditorMode = false;
let startX, startY, editBox;

document.addEventListener('keydown', (e) => {
    // 按下 Shift + E 開關編輯模式
    if (e.key === 'E' && e.shiftKey) {
        isEditorMode = !isEditorMode;
        console.log(`%c🔧 開發者模式: ${isEditorMode ? '開' : '關'}`, 'color: yellow; font-weight: bold; background: #222; padding: 2px 5px;');
        
        if (isEditorMode) {
            hitbox.style.display = 'none'; // 隱藏原本的感應區
            idleVideo.style.pointerEvents = 'auto'; // 允許點擊影片
            idleVideo.style.cursor = 'crosshair';
        } else {
            hitbox.style.display = 'block';
            idleVideo.style.pointerEvents = 'none';
            idleVideo.style.cursor = 'default';
        }
    }
});

idleVideo.addEventListener('mousedown', (e) => {
    if (!isEditorMode) return;
    const rect = idleVideo.getBoundingClientRect();
    
    // 計算相對於影片的百分比座標
    startX = ((e.clientX - rect.left) / rect.width) * 100;
    startY = ((e.clientY - rect.top) / rect.height) * 100;
    
    if (editBox) editBox.remove();
    editBox = document.createElement('div');
    editBox.style.position = 'absolute';
    editBox.style.border = '2px dashed #00ff00';
    editBox.style.background = 'rgba(0, 255, 0, 0.2)';
    editBox.style.left = startX + '%';
    editBox.style.top = startY + '%';
    editBox.style.zIndex = 9999;
    document.getElementById('storybook-container').appendChild(editBox);
    
    const onMouseMove = (me) => {
        const currentX = ((me.clientX - rect.left) / rect.width) * 100;
        const currentY = ((me.clientY - rect.top) / rect.height) * 100;
        
        const left = Math.min(startX, currentX);
        const top = Math.min(startY, currentY);
        const width = Math.abs(currentX - startX);
        const height = Math.abs(currentY - startY);
        
        editBox.style.left = left + '%';
        editBox.style.top = top + '%';
        editBox.style.width = width + '%';
        editBox.style.height = height + '%';
    };
    
    const onMouseUp = (me) => {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        
        const currentX = ((me.clientX - rect.left) / rect.width) * 100;
        const currentY = ((me.clientY - rect.top) / rect.height) * 100;
        
        const left = Math.min(startX, currentX).toFixed(1);
        const top = Math.min(startY, currentY).toFixed(1);
        const width = Math.abs(currentX - startX).toFixed(1);
        const height = Math.abs(currentY - startY).toFixed(1);
        
        const resultText = `{ left: ${left}, top: ${top}, width: ${width}, height: ${height} }`;
        console.log(`%c[Page ${currentPageIndex + 1}] Hitbox 設定：\n${resultText}`, 'color: #00ff00; font-weight: bold;');
        
        // 自動複製到剪貼簿 (如果瀏覽器允許)
        navigator.clipboard.writeText(resultText).then(() => {
             console.log("✅ 已自動複製到剪貼簿！直接貼上到 script.js 即可。");
        }).catch(() => {});
        
        setTimeout(() => { if(editBox) editBox.remove(); }, 2000);
    };
    
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
});
