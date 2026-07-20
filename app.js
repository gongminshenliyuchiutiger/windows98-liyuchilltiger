// Windows 98 Core OS Logic (Window Management, Taskbar, Start Menu, Mascot & Clippy Dragging, Startup, BSOD, Personalization, XYZZY Cheat Mode)

document.addEventListener('DOMContentLoaded', () => {
  // 全域狀態
  let maxZIndex = 10;
  const windows = {}; // 保存所有視窗的狀態 (例如是否最大化、之前的坐標等)
  
  // 元素獲取
  const startBtn = document.getElementById('start-btn');
  const startMenu = document.getElementById('start-menu');
  const desktop = document.getElementById('desktop');
  const taskbarApps = document.getElementById('taskbar-apps');
  const taskbarClock = document.getElementById('taskbar-clock');
  const mascot = document.getElementById('mascot');
  
  const bootScreen = document.getElementById('boot-screen');
  const bootEnterBtn = document.getElementById('boot-enter-btn');
  const bsodScreen = document.getElementById('bsod-screen');
  const contextMenu = document.getElementById('desktop-context-menu');
  const displayPropsWin = document.getElementById('win-display-properties');

  const clippy = document.getElementById('clippy');
  const clippyBubble = document.getElementById('clippy-bubble');
  const clippyText = document.getElementById('clippy-text');
  const xyzzyIndicator = document.getElementById('xyzzy-indicator');

  // ================= 1. 系統背景色彩與持久化 =================
  const defaultBgColor = '#008080';
  let currentBgColor = localStorage.getItem('win98_desktop_bgcolor') || defaultBgColor;
  
  function applyDesktopBgColor(color) {
    document.body.style.backgroundColor = color;
    desktop.style.backgroundColor = color;
    currentBgColor = color;
  }
  applyDesktopBgColor(currentBgColor);

  // ================= 2. 初始化工作列時鐘 =================
  function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    taskbarClock.textContent = `${hours}:${minutes} ${ampm}`;
  }
  updateClock();
  setInterval(updateClock, 60000);

  // ================= 3. Web Audio API 經典開機音效合成 =================
  function playStartupSound() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;

      // A. 低音弦樂鋪底 (Bass Pads - 溫暖鋸齒波)
      const bassFreqs = [110, 165, 220]; 
      bassFreqs.forEach(freq => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(180, now);
        filter.frequency.exponentialRampToValueAtTime(500, now + 2);
        filter.frequency.exponentialRampToValueAtTime(250, now + 5);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 1.2);
        gain.gain.exponentialRampToValueAtTime(0.04, now + 4);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 6.5);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now);
        osc.stop(now + 7);
      });

      // B. 上升暖音和弦 (Rising Arpeggio)
      const notes = [
        { time: 0.8, freq: 329.63 }, // E4
        { time: 1.1, freq: 440.00 }, // A4
        { time: 1.4, freq: 554.37 }, // C#5
        { time: 1.7, freq: 659.25 }, // E5
        { time: 2.0, freq: 880.00 }  // A5
      ];
      notes.forEach(note => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'triangle'; 
        osc.frequency.setValueAtTime(note.freq, now + note.time);
        
        gain.gain.setValueAtTime(0, now);
        gain.gain.setValueAtTime(0, now + note.time);
        gain.gain.linearRampToValueAtTime(0.04, now + note.time + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.02, now + note.time + 2.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + note.time + 4.5);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(now + note.time);
        osc.stop(now + note.time + 5);
      });

      // C. 高頻亮彩風鈴閃爍 (Shimmering Bells)
      for (let i = 0; i < 18; i++) {
        const bellTime = now + 2.8 + i * 0.18 + Math.random() * 0.1;
        const bellFreq = 2200 + Math.random() * 1300; 

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'sine'; 
        osc.frequency.setValueAtTime(bellFreq, bellTime);

        gain.gain.setValueAtTime(0, now);
        gain.gain.setValueAtTime(0, bellTime);
        gain.gain.linearRampToValueAtTime(0.012, bellTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, bellTime + 0.22);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(bellTime);
        osc.stop(bellTime + 0.3);
      }
    } catch (e) {
      console.warn("開機音效播放失敗：", e);
    }
  }

  // ================= 4. 開機畫面淡出互動 =================
  bootEnterBtn.addEventListener('click', () => {
    playStartupSound();
    bootScreen.style.transition = 'opacity 0.8s ease-in-out';
    bootScreen.style.opacity = '0';
    setTimeout(() => {
      bootScreen.classList.add('hidden');
      openWindow('win-mycomputer');
      
      // 開機成功後，3秒鐘 Clippy 自動打招呼
      setTimeout(() => {
        showClippyMsg("哈囉！我是大眼夾小助理！歡迎來到 Liyuchiutiger OS 98，今天有什麼我可以幫忙的嗎？");
      }, 3000);
    }, 800);
  });

  // ================= 5. 藍屏當機 (BSOD) 彩蛋 =================
  const startShutdown = document.getElementById('start-menu-shutdown');
  
  function triggerBSOD() {
    bsodScreen.classList.remove('hidden');
    const dismissBSOD = () => {
      bsodScreen.classList.add('hidden');
      document.removeEventListener('keydown', dismissBSOD);
      document.removeEventListener('mousedown', dismissBSOD);
    };
    setTimeout(() => {
      document.addEventListener('keydown', dismissBSOD);
      document.addEventListener('mousedown', dismissBSOD);
    }, 200);
  }

  startShutdown.addEventListener('click', (e) => {
    e.stopPropagation();
    startMenu.classList.add('hidden');
    triggerBSOD();
  });

  // ================= 6. 桌面右鍵選單 (Context Menu) =================
  desktop.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    startMenu.classList.add('hidden');
    startBtn.classList.remove('win-inset');
    startBtn.classList.add('win-outset-button');
    startBtn.style.paddingTop = '';
    startBtn.style.paddingLeft = '';

    contextMenu.style.left = `${e.clientX}px`;
    contextMenu.style.top = `${e.clientY}px`;
    contextMenu.classList.remove('hidden');
    
    maxZIndex++;
    contextMenu.style.zIndex = maxZIndex + 50;
  });

  document.getElementById('context-menu-properties').addEventListener('click', (e) => {
    const target = e.target.getAttribute('data-target');
    openWindow(target);
    contextMenu.classList.add('hidden');
  });

  // ================= 7. 控制台 - 顯示屬性 (背景設定 & 螢幕保護) 邏輯 =================
  const previewScreen = document.getElementById('preview-screen');
  const colorBtns = document.querySelectorAll('.color-select-btn');
  let selectedTempColor = currentBgColor;

  previewScreen.style.backgroundColor = currentBgColor;

  colorBtns.forEach(btn => {
    const btnColor = btn.getAttribute('data-color');
    if (btnColor.toLowerCase() === currentBgColor.toLowerCase()) {
      btn.classList.add('active-color');
    }

    btn.addEventListener('click', () => {
      colorBtns.forEach(b => b.classList.remove('active-color'));
      btn.classList.add('active-color');
      selectedTempColor = btnColor;
      previewScreen.style.backgroundColor = btnColor;
    });
  });

  // --- 分頁標籤切換邏輯 ---
  const tabBtnBg = document.getElementById('display-tab-btn-bg');
  const tabBtnSs = document.getElementById('display-tab-btn-ss');
  const tabBgContent = document.getElementById('display-tab-bg-content');
  const tabSsContent = document.getElementById('display-tab-ss-content');
  const displayStatusText = document.getElementById('display-status-text');

  if (tabBtnBg && tabBtnSs) {
    tabBtnBg.addEventListener('click', () => {
      tabBgContent.classList.remove('hidden');
      tabSsContent.classList.add('hidden');
      
      tabBtnBg.className = "win-inset px-3 py-1 font-bold bg-[#c0c0c0]";
      tabBtnBg.style.paddingTop = "2px";
      tabBtnBg.style.paddingLeft = "2px";

      tabBtnSs.className = "win-outset-button px-3 py-1 bg-[#c0c0c0]";
      tabBtnSs.style.paddingTop = "2px";
      tabBtnSs.style.paddingLeft = "2px";

      if (displayStatusText) displayStatusText.innerText = "個人化桌布設定";
    });

    tabBtnSs.addEventListener('click', () => {
      tabSsContent.classList.remove('hidden');
      tabBgContent.classList.add('hidden');

      tabBtnSs.className = "win-inset px-3 py-1 font-bold bg-[#c0c0c0]";
      tabBtnSs.style.paddingTop = "2px";
      tabBtnSs.style.paddingLeft = "2px";

      tabBtnBg.className = "win-outset-button px-3 py-1 bg-[#c0c0c0]";
      tabBtnBg.style.paddingTop = "2px";
      tabBtnBg.style.paddingLeft = "2px";

      if (displayStatusText) displayStatusText.innerText = "螢幕保護程式設定";
    });
  }

  // --- 螢幕保護程式事件綁定 ---
  const ssTestBtn = document.getElementById('ss-btn-test');
  const ssSelectType = document.getElementById('ss-select-type');
  const ssInputTimeout = document.getElementById('ss-input-timeout');

  if (ssTestBtn && ssSelectType) {
    ssTestBtn.addEventListener('click', () => {
      const type = ssSelectType.value;
      if (type !== 'none' && window.startScreensaver) {
        window.startScreensaver(type);
      } else {
        alert('請先選擇星空或線條屏保，再進行測試！');
      }
    });
  }

  document.getElementById('display-btn-ok').addEventListener('click', () => {
    applyDesktopBgColor(selectedTempColor);
    localStorage.setItem('win98_desktop_bgcolor', selectedTempColor);

    if (ssSelectType && ssInputTimeout && window.setScreensaverConfig) {
      const type = ssSelectType.value;
      const timeout = parseInt(ssInputTimeout.value) || 60;
      window.setScreensaverConfig(type, timeout);
      localStorage.setItem('win98_screensaver_type', type);
      localStorage.setItem('win98_screensaver_timeout', timeout.toString());
    }

    closeWindow('win-display-properties');
  });

  document.getElementById('display-btn-cancel').addEventListener('click', () => {
    selectedTempColor = currentBgColor;
    previewScreen.style.backgroundColor = currentBgColor;
    colorBtns.forEach(b => {
      b.classList.remove('active-color');
      if (b.getAttribute('data-color').toLowerCase() === currentBgColor.toLowerCase()) {
        b.classList.add('active-color');
      }
    });

    const savedType = localStorage.getItem('win98_screensaver_type') || 'starfield';
    const savedTimeout = localStorage.getItem('win98_screensaver_timeout') || '60';
    if (ssSelectType) ssSelectType.value = savedType;
    if (ssInputTimeout) ssInputTimeout.value = savedTimeout;

    closeWindow('win-display-properties');
  });

  // --- 初始化加載已儲存的屏保設定 ---
  setTimeout(() => {
    const savedType = localStorage.getItem('win98_screensaver_type') || 'starfield';
    const savedTimeout = localStorage.getItem('win98_screensaver_timeout') || '60';
    if (ssSelectType) ssSelectType.value = savedType;
    if (ssInputTimeout) ssInputTimeout.value = savedTimeout;
    if (window.setScreensaverConfig) {
      window.setScreensaverConfig(savedType, parseInt(savedTimeout));
    }
  }, 500);

  // ================= 8. Clippy 助理邏輯與對話彩蛋 =================
  const clippyPhrases = [
    "需要我幫忙嗎？比如寫一些帶有 Bug 的程式碼？",
    "踩地雷踩到炸彈？偷偷在桌面上敲鍵盤「xyzzy」開啟透視作弊模式試試！",
    "本機系統已完美標記版權：Copyright © Liyuchiutiger Gongminshen！",
    "大眼夾提示：在桌面上點右鍵「內容」可以更換精美的懷舊背景色！",
    "Internet Explorer 裡面有虎哥在 1998 年建立的珍貴個人網頁喔！",
    "看來您正在移動滑鼠！滑鼠的滑動會讓「效能監視器」的 CPU 使用率上升喔！",
    "大眼夾覺得 LiyuChillGuy 這個吉祥物非常有精神！滑動滑鼠懸停他看看！",
    "如果想要開機音樂再響起，重新整理網頁就行囉！",
    "點擊「開始」->「關閉系統」可以觸發傳說中的藍屏當機 (BSOD)！",
    "👍 快去點讚追蹤【快樂鯉魚秋老虎】FB 粉絲專頁！聽說追蹤的人踩地雷永遠不會踩到雷喔！",
    "大眼夾強烈推薦您造訪 FB 專頁【快樂鯉魚秋老虎】！點擊桌面空白處右鍵也能直達喔！"
  ];

  function showClippyMsg(msg) {
    clippyText.textContent = msg;
    clippyBubble.classList.remove('hidden');
    // 撥放一個紙張摩擦聲 (Web Audio 合成音效)
    playPaperSound();
  }

  function playPaperSound() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.12);
      
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch(e) {}
  }

  // 點擊 Clippy 切換語錄
  clippy.addEventListener('click', (e) => {
    e.stopPropagation();
    const randPhrase = clippyPhrases[Math.floor(Math.random() * clippyPhrases.length)];
    showClippyMsg(randPhrase);
  });

  // 點擊桌面隱藏 Clippy 的對話框 (保留 Clippy 本體)
  document.addEventListener('click', () => {
    clippyBubble.classList.add('hidden');
  });

  // Clippy 隨機眨眼計時器 (適配新的 SVG 結構)
  function clippyEyeBlink() {
    const whiteEyes = document.querySelectorAll('#clippy ellipse');
    const eyeL = document.getElementById('clippy-eye-l');
    const eyeR = document.getElementById('clippy-eye-r');
    
    if (whiteEyes.length === 2 && eyeL && eyeR) {
      // 眨眼：眼白高度縮小，瞳孔半徑縮小
      whiteEyes[0].setAttribute('ry', '1.5');
      whiteEyes[1].setAttribute('ry', '1.5');
      eyeL.setAttribute('r', '0.5');
      eyeR.setAttribute('r', '0.5');
      
      setTimeout(() => {
        // 回復
        whiteEyes[0].setAttribute('ry', '10');
        whiteEyes[1].setAttribute('ry', '10');
        eyeL.setAttribute('r', '3.5');
        eyeR.setAttribute('r', '3.5');
      }, 200);
    }

    // 下次眨眼隨機 4 ~ 10 秒
    setTimeout(clippyEyeBlink, 4000 + Math.random() * 6000);
  }
  setTimeout(clippyEyeBlink, 5000);

  // Clippy 拖曳功能
  let isClippyDragging = false;
  let clippyStartX, clippyStartY;
  let clippyStartLeft, clippyStartTop;

  clippy.addEventListener('mousedown', (e) => {
    if (e.target.closest('#clippy-bubble')) return; // 點對話框不拖曳
    isClippyDragging = true;
    clippyStartX = e.clientX;
    clippyStartY = e.clientY;
    clippyStartLeft = clippy.offsetLeft;
    clippyStartTop = clippy.offsetTop;
    clippy.style.zIndex = 2500;

    document.addEventListener('mousemove', dragClippy);
    document.addEventListener('mouseup', stopDragClippy);
    e.preventDefault();
  });

  function dragClippy(e) {
    if (!isClippyDragging) return;
    const dx = e.clientX - clippyStartX;
    const dy = e.clientY - clippyStartY;
    positionClippy(clippyStartLeft + dx, clippyStartTop + dy);
  }

  function positionClippy(left, top) {
    const maxLeft = window.innerWidth - clippy.offsetWidth;
    const maxTop = window.innerHeight - clippy.offsetHeight - 40;
    const finalLeft = Math.max(0, Math.min(left, maxLeft));
    const finalTop = Math.max(0, Math.min(top, maxTop));
    
    clippy.style.left = `${finalLeft}px`;
    clippy.style.top = `${finalTop}px`;
    clippy.style.right = 'auto';
    clippy.style.bottom = 'auto';
  }

  function stopDragClippy() {
    isClippyDragging = false;
    document.removeEventListener('mousemove', dragClippy);
    document.removeEventListener('mouseup', stopDragClippy);
  }

  // ================= 9. XYZZY 鍵盤密技作弊模式 =================
  const cheatSequence = ['x', 'y', 'z', 'z', 'y'];
  let inputSequence = [];
  let isCheatModeActive = false;

  document.addEventListener('keydown', (e) => {
    // 當前焦點不在 input/textarea 時才收集作弊碼
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;

    inputSequence.push(e.key.toLowerCase());
    if (inputSequence.length > cheatSequence.length) {
      inputSequence.shift();
    }

    // 檢查是否符合作弊碼
    if (inputSequence.join('') === cheatSequence.join('')) {
      isCheatModeActive = !isCheatModeActive;
      inputSequence = []; // 清空

      if (isCheatModeActive) {
        xyzzyIndicator.classList.remove('hidden');
        xyzzyIndicator.style.backgroundColor = '#ffffff'; // 預設白/亮灰
        showClippyMsg("🔮 踩地雷【XYZZY】透視作弊模式已啟動！滑鼠懸停格子的地雷狀態會顯示在螢幕最左上角（紅代表地雷，綠代表安全）。");
      } else {
        xyzzyIndicator.classList.add('hidden');
        showClippyMsg("🔮 作弊模式已關閉！地雷探針已收回。");
      }
    }
  });

  // 監聽地雷雷區的滑鼠移動
  document.addEventListener('mouseover', (e) => {
    if (!isCheatModeActive) return;
    
    const cell = e.target.closest('.mine-btn');
    if (cell && !cell.classList.contains('revealed')) {
      // 解析座標
      const parts = cell.id.split('-');
      if (parts.length === 3) {
        const r = parseInt(parts[1]);
        const c = parseInt(parts[2]);

        // 讀取 games.js 暴露在 window 的 grid
        if (window.minesweeperGrid && window.minesweeperGrid[r] && window.minesweeperGrid[r][c]) {
          const cellData = window.minesweeperGrid[r][c];
          if (cellData.isMine) {
            xyzzyIndicator.style.backgroundColor = 'red';
          } else {
            xyzzyIndicator.style.backgroundColor = '#00ff00';
          }
        }
      }
    } else {
      // 如果移開格子，將指示燈重置為白色
      if (isCheatModeActive) {
        xyzzyIndicator.style.backgroundColor = '#ffffff';
      }
    }
  });

  // ================= 10. 視窗置頂與狀態管理 =================

  function setActiveWindow(winId) {
    const win = document.getElementById(winId);
    if (!win || win.classList.contains('hidden')) return;

    maxZIndex++;
    win.style.zIndex = maxZIndex;

    document.querySelectorAll('.window').forEach(w => {
      const titlebar = w.querySelector('.win-titlebar');
      if (titlebar) {
        titlebar.classList.add('inactive');
      }
    });

    const activeTitlebar = win.querySelector('.win-titlebar');
    if (activeTitlebar) {
      activeTitlebar.classList.remove('inactive');
    }

    updateTaskbarButtons(winId);
  }

  function updateTaskbarButtons(activeWinId = null) {
    document.querySelectorAll('.taskbar-app-btn').forEach(btn => {
      const targetId = btn.getAttribute('data-target');
      if (targetId === activeWinId) {
        btn.classList.remove('win-outset-button');
        btn.classList.add('win-inset');
        btn.style.paddingTop = '2px';
        btn.style.paddingLeft = '2px';
      } else {
        btn.classList.add('win-outset-button');
        btn.classList.remove('win-inset');
        btn.style.paddingTop = '';
        btn.style.paddingLeft = '';
      }
    });
  }

  function registerWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;

    windows[winId] = {
      isMaximized: false,
      originalRect: {
        left: win.style.left || '100px',
        top: win.style.top || '100px',
        width: win.style.width || '',
        height: win.style.height || ''
      }
    };

    win.addEventListener('mousedown', () => {
      setActiveWindow(winId);
    });

    const titlebar = win.querySelector('.win-titlebar');
    if (titlebar) {
      let isDragging = false;
      let startX, startY;
      let startLeft, startTop;

      titlebar.addEventListener('mousedown', (e) => {
        if (e.target.closest('button')) return;
        if (windows[winId].isMaximized) return;

        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startLeft = parseInt(win.style.left) || win.offsetLeft;
        startTop = parseInt(win.style.top) || win.offsetTop;
        
        setActiveWindow(winId);
        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', stopDrag);
        e.preventDefault();
      });

      function drag(e) {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        
        let newLeft = startLeft + dx;
        let newTop = startTop + dy;

        const maxLeft = window.innerWidth - 100;
        const maxTop = window.innerHeight - 80;
        newLeft = Math.max(-100, Math.min(newLeft, maxLeft));
        newTop = Math.max(0, Math.min(newTop, maxTop));

        win.style.left = `${newLeft}px`;
        win.style.top = `${newTop}px`;
      }

      function stopDrag() {
        isDragging = false;
        document.removeEventListener('mousemove', drag);
        document.removeEventListener('mouseup', stopDrag);
        windows[winId].originalRect.left = win.style.left;
        windows[winId].originalRect.top = win.style.top;
      }

      titlebar.addEventListener('dblclick', (e) => {
        if (e.target.closest('button')) return;
        toggleMaximize(winId);
      });
    }

    const btnClose = win.querySelector('.btn-close');
    if (btnClose) {
      btnClose.addEventListener('click', () => closeWindow(winId));
    }

    const btnMaximize = win.querySelector('.btn-maximize');
    if (btnMaximize && !btnMaximize.classList.contains('disabled')) {
      btnMaximize.addEventListener('click', () => toggleMaximize(winId));
    }

    const btnMinimize = win.querySelector('.btn-minimize');
    if (btnMinimize) {
      btnMinimize.addEventListener('click', () => minimizeWindow(winId));
    }

    // 視窗拉伸縮放 (Resize) 邏輯
    const resizableWins = ['win-mycomputer', 'win-ie', 'win-notepad', 'win-monitor', 'win-timer', 'win-paint'];
    if (resizableWins.includes(winId)) {
      const handle = document.createElement('div');
      handle.className = 'resizer-handle';
      win.appendChild(handle);

      handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (windows[winId].isMaximized) return; // 最大化時禁止手動拉伸

        const startWidth = win.offsetWidth;
        const startHeight = win.offsetHeight;
        const startX = e.clientX;
        const startY = e.clientY;

        setActiveWindow(winId);

        function onMouseMove(moveEvent) {
          let newWidth = startWidth + (moveEvent.clientX - startX);
          let newHeight = startHeight + (moveEvent.clientY - startY);

          // 限制最小寬高尺寸
          newWidth = Math.max(340, newWidth);
          newHeight = Math.max(240, newHeight);

          win.style.width = `${newWidth}px`;
          win.style.height = `${newHeight}px`;

          // 如果是效能監視器，拉動時自動重繪圖表以自適應新尺寸
          if (winId === 'win-monitor' && window.myMonitorChart) {
            window.myMonitorChart.resize();
          }
        }

        function onMouseUp() {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);

          // 儲存當前拉伸的大小作為視窗的原始尺寸
          windows[winId].originalRect.width = win.style.width;
          windows[winId].originalRect.height = win.style.height;
        }

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      });
    }
  }

  function toggleMaximize(winId) {
    const win = document.getElementById(winId);
    const state = windows[winId];
    if (win.querySelector('.btn-maximize').classList.contains('disabled')) return;

    if (!state.isMaximized) {
      state.originalRect = {
        left: win.style.left,
        top: win.style.top,
        width: win.style.width,
        height: win.style.height
      };
      win.style.left = '0';
      win.style.top = '0';
      win.style.width = '100%';
      win.style.height = `calc(100vh - 40px)`;
      win.classList.remove('win-outset');
      state.isMaximized = true;
      win.querySelector('.btn-maximize').textContent = '🗗';
    } else {
      win.style.left = state.originalRect.left;
      win.style.top = state.originalRect.top;
      win.style.width = state.originalRect.width;
      win.style.height = state.originalRect.height;
      win.classList.add('win-outset');
      state.isMaximized = false;
      win.querySelector('.btn-maximize').textContent = '🗖';
    }
    window.dispatchEvent(new Event('resize'));
  }

  function minimizeWindow(winId) {
    const win = document.getElementById(winId);
    win.classList.add('hidden');
    updateTaskbarButtons();
  }

  function closeWindow(winId) {
    const win = document.getElementById(winId);
    win.classList.add('hidden');
    const btn = document.querySelector(`.taskbar-app-btn[data-target="${winId}"]`);
    if (btn) btn.remove();
  }

  function openWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;

    win.classList.remove('hidden');
    setActiveWindow(winId);

    let btn = document.querySelector(`.taskbar-app-btn[data-target="${winId}"]`);
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'taskbar-app-btn win-outset-button flex items-center space-x-1 px-2.5 h-[28px] text-xs font-bold font-sans max-w-[120px] truncate focus:outline-none';
      btn.setAttribute('data-target', winId);
      
      const winIcon = win.querySelector('.win-titlebar svg');
      const iconClone = winIcon ? winIcon.cloneNode(true) : '';
      if (iconClone) {
        iconClone.setAttribute('class', 'w-3.5 h-3.5 flex-shrink-0');
        btn.appendChild(iconClone);
      }
      
      const titleText = win.querySelector('.title-text').textContent;
      const textSpan = document.createElement('span');
      textSpan.className = 'truncate';
      textSpan.textContent = titleText;
      btn.appendChild(textSpan);

      btn.addEventListener('click', () => {
        const isHidden = win.classList.contains('hidden');
        const isActive = win.style.zIndex == maxZIndex && !win.querySelector('.win-titlebar').classList.contains('inactive') && !isHidden;

        if (isHidden) {
          win.classList.remove('hidden');
          setActiveWindow(winId);
        } else if (isActive) {
          minimizeWindow(winId);
        } else {
          setActiveWindow(winId);
        }
      });

      taskbarApps.appendChild(btn);
    }
    
    setActiveWindow(winId);
    
    if (winId === 'win-monitor' && typeof window.initMonitorChart === 'function') {
      window.initMonitorChart();
    }
    
    if (winId === 'win-ie') {
      let count = parseInt(localStorage.getItem('win98_ie_counter')) || 28452;
      count += Math.floor(Math.random() * 3) + 1;
      localStorage.setItem('win98_ie_counter', count);
      const ieCounter = document.getElementById('ie-counter');
      if (ieCounter) {
        ieCounter.textContent = String(count).padStart(7, '0');
      }
    }
  }

  // 註冊所有視窗
  document.querySelectorAll('.window').forEach(win => {
    registerWindow(win.id);
  });

  // ================= 桌面捷徑點擊選中與開啟 =================
  document.querySelectorAll('.desktop-icon').forEach(icon => {
    icon.addEventListener('click', (e) => {
      e.stopPropagation();
      contextMenu.classList.add('hidden');
      
      document.querySelectorAll('.desktop-icon').forEach(i => {
        i.classList.remove('icon-selected');
        i.querySelector('span').classList.remove('icon-selected');
      });
      icon.classList.add('icon-selected');
      icon.querySelector('span').classList.add('icon-selected');
    });

    icon.addEventListener('dblclick', (e) => {
      const targetId = icon.getAttribute('data-target');
      openWindow(targetId);
    });
  });

  // 點擊桌面空白處
  document.addEventListener('click', () => {
    document.querySelectorAll('.desktop-icon').forEach(i => {
      i.classList.remove('icon-selected');
      i.querySelector('span').classList.remove('icon-selected');
    });
    startMenu.classList.add('hidden');
    contextMenu.classList.add('hidden');
    startBtn.classList.add('win-outset-button');
    startBtn.classList.remove('win-inset');
    startBtn.style.paddingTop = '';
    startBtn.style.paddingLeft = '';
  });

  // 開始按鈕
  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    contextMenu.classList.add('hidden');
    const isHidden = startMenu.classList.contains('hidden');
    if (isHidden) {
      startMenu.classList.remove('hidden');
      startBtn.classList.remove('win-outset-button');
      startBtn.classList.add('win-inset');
      startBtn.style.paddingTop = '2px';
      startBtn.style.paddingLeft = '2px';
      
      maxZIndex++;
      startMenu.style.zIndex = maxZIndex + 10;
    } else {
      startMenu.classList.add('hidden');
      startBtn.classList.add('win-outset-button');
      startBtn.classList.remove('win-inset');
      startBtn.style.paddingTop = '';
      startBtn.style.paddingLeft = '';
    }
  });

  // 開始選單項目
  document.querySelectorAll('#start-menu .win-menu-item').forEach(item => {
    item.addEventListener('click', () => {
      const targetId = item.getAttribute('data-target');
      if (targetId) {
        openWindow(targetId);
      }
      startMenu.classList.add('hidden');
      startBtn.classList.add('win-outset-button');
      startBtn.classList.remove('win-inset');
      startBtn.style.paddingTop = '';
      startBtn.style.paddingLeft = '';
    });
  });

  // ================= 吉祥物 LiyuChillGuy 拖曳邏輯 =================
  let isMascotDragging = false;
  let mascotStartX, mascotStartY;
  let mascotStartLeft, mascotStartTop;

  mascot.addEventListener('mousedown', (e) => {
    isMascotDragging = true;
    mascotStartX = e.clientX;
    mascotStartY = e.clientY;
    mascotStartLeft = mascot.offsetLeft;
    mascotStartTop = mascot.offsetTop;
    mascot.style.zIndex = 999;

    document.addEventListener('mousemove', dragMascot);
    document.addEventListener('mouseup', stopDragMascot);
    e.preventDefault();
  });

  mascot.addEventListener('touchstart', (e) => {
    isMascotDragging = true;
    const touch = e.touches[0];
    mascotStartX = touch.clientX;
    mascotStartY = touch.clientY;
    mascotStartLeft = mascot.offsetLeft;
    mascotStartTop = mascot.offsetTop;
    mascot.style.zIndex = 999;

    document.addEventListener('touchmove', dragMascotTouch, { passive: false });
    document.addEventListener('touchend', stopDragMascotTouch);
  });

  function dragMascot(e) {
    if (!isMascotDragging) return;
    const dx = e.clientX - mascotStartX;
    const dy = e.clientY - mascotStartY;
    positionMascot(mascotStartLeft + dx, mascotStartTop + dy);
  }

  function dragMascotTouch(e) {
    if (!isMascotDragging) return;
    const touch = e.touches[0];
    const dx = touch.clientX - mascotStartX;
    const dy = touch.clientY - mascotStartY;
    positionMascot(mascotStartLeft + dx, mascotStartTop + dy);
    e.preventDefault();
  }

  function positionMascot(left, top) {
    const maxLeft = window.innerWidth - mascot.offsetWidth;
    const maxTop = window.innerHeight - mascot.offsetHeight - 40;
    const finalLeft = Math.max(0, Math.min(left, maxLeft));
    const finalTop = Math.max(0, Math.min(top, maxTop));
    
    mascot.style.left = `${finalLeft}px`;
    mascot.style.top = `${finalTop}px`;
    mascot.style.right = 'auto';
    mascot.style.bottom = 'auto';
  }

  function stopDragMascot() {
    isMascotDragging = false;
    document.removeEventListener('mousemove', dragMascot);
    document.removeEventListener('mouseup', stopDragMascot);
  }

  function stopDragMascotTouch() {
    isMascotDragging = false;
    document.removeEventListener('touchmove', dragMascotTouch);
    document.removeEventListener('touchend', stopDragMascotTouch);
  }

  // ================= 9. 我的電腦 - 虛擬檔案系統與 C: 槽檔案導航 =================
  const virtualFS = {
    'C:': {
      type: 'dir',
      name: '本機磁碟 (C:)',
      children: {
        'fileC': {
          type: 'dir',
          name: 'fileC',
          children: {
            '關於快樂鯉魚秋老虎.txt': {
              type: 'file',
              name: '關於快樂鯉魚秋老虎.txt',
              localPath: 'fileC/關於快樂鯉魚秋老虎.txt',
              content: 'FB粉絲專頁｜快樂鯉魚秋老虎\nhttps://www.facebook.com/happyliyuchilltiger/\n\n「嗨，我又寫了一個系統！」\n\n現任新北市立雙溪高級中學註冊組長，公民科＆資訊科技科「雙專長」教師，於「公民神」「資訊神」擔任造神者，同時兼任「跳神」，享受於沉浸式跳繩，沉浸於數位科技世界：樂自己、亮教學、優行政。\n\n#快樂鯉魚秋老虎 #數位成癮 #沉浸式寫CODE #與AI好朋友 #系統開發 #vibecoding #佛系生產 #樂自己亮教學優行政 #靈感啟發 #創新教學 #高效行政 #在生活中埋彩蛋就是我的快樂泉源 #求質人生\n\n✉︎ 邱俐瑜LiyuChill | e85069@ntpc.edu.tw'
            },
            'Gemini AI認證講師（2026.05.01）Google for Education Certified Trainer.jpg': {
              type: 'image',
              name: 'Gemini AI認證講師（2026.05.01）Google for Education Certified Trainer.jpg',
              localPath: 'fileC/Gemini AI認證講師（2026.05.01）Google for Education Certified Trainer.jpg'
            }
          }
        },
        'Windows': {
          type: 'dir',
          name: 'Windows',
          children: {
            'System32': {
              type: 'dir',
              name: 'System32',
              children: {}
            }
          }
        }
      }
    }
  };

  const initialMyCompHtml = document.getElementById('mycomp-content-area').innerHTML;
  const navigationHistory = [];
  let currentPath = 'root';

  const mycompContent = document.getElementById('mycomp-content-area');
  const mycompBackBtn = document.getElementById('mycomp-btn-back');
  const mycompAddress = document.getElementById('mycomp-address-bar');
  const mycompStatus = document.getElementById('mycomp-status-text');

  function updateMycompToolbar(path) {
    currentPath = path;
    if (mycompAddress) {
      if (path === 'root') {
        mycompAddress.value = '我的電腦';
      } else {
        mycompAddress.value = path;
      }
    }
    
    if (mycompBackBtn) {
      if (navigationHistory.length > 0) {
        mycompBackBtn.removeAttribute('disabled');
        mycompBackBtn.classList.remove('disabled', 'opacity-50');
      } else {
        mycompBackBtn.setAttribute('disabled', 'true');
        mycompBackBtn.classList.add('disabled', 'opacity-50');
      }
    }

    if (mycompStatus) {
      mycompStatus.innerText = path === 'root' ? '就緒' : `路徑: ${path}`;
    }
  }

  function renderVirtualDir(path, dirNode) {
    if (!mycompContent) return;
    mycompContent.innerHTML = '';
    
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-4 gap-4 w-full';

    Object.keys(dirNode.children).forEach(key => {
      const child = dirNode.children[key];
      const itemEl = document.createElement('div');
      itemEl.className = 'flex flex-col items-center text-center p-2 rounded border border-transparent hover:border-gray-300 hover:bg-gray-50 cursor-pointer group';
      
      let iconSvg = '';
      if (child.type === 'dir') {
        iconSvg = `
          <svg viewBox="0 0 32 32" class="w-10 h-10 mb-1 group-active:scale-95 transition-transform">
            <path d="M2 6 L2 26 L30 26 L30 8 L14 8 L11 5 L2 5 Z" fill="#ffd700" stroke="#b8860b" stroke-width="1.2"/>
            <path d="M2 8 L29 8 M14 8 L11 5" fill="none" stroke="#fff" stroke-width="1"/>
          </svg>
        `;
      } else if (child.type === 'image') {
        iconSvg = `
          <svg viewBox="0 0 32 32" class="w-10 h-10 mb-1 group-active:scale-95 transition-transform">
            <path d="M4 10 C4 6, 14 5, 18 9 C21 12, 29 12, 29 17 C29 24, 21 28, 14 28 C7 28, 4 24, 4 17 Z" fill="#f5deb3" stroke="#8b4513" stroke-width="1"/>
            <circle cx="9" cy="12" r="1.5" fill="#ff0000"/>
            <circle cx="14" cy="11" r="1.5" fill="#00ff00"/>
            <circle cx="19" cy="14" r="1.5" fill="#0000ff"/>
            <ellipse cx="22" cy="22" rx="1.5" ry="2" fill="#008080"/>
          </svg>
        `;
      } else {
        iconSvg = `
          <svg viewBox="0 0 32 32" class="w-10 h-10 mb-1 group-active:scale-95 transition-transform">
            <rect x="6" y="3" width="20" height="26" fill="#fff" stroke="#000" stroke-width="1.2"/>
            <line x1="10" y1="10" x2="22" y2="10" stroke="#add8e6" stroke-width="1.5"/>
            <line x1="10" y1="15" x2="22" y2="15" stroke="#add8e6" stroke-width="1.5"/>
            <line x1="10" y1="20" x2="18" y2="20" stroke="#add8e6" stroke-width="1.5"/>
          </svg>
        `;
      }

      itemEl.innerHTML = `
        <div class="flex items-center justify-center">${iconSvg}</div>
        <span class="text-xs text-gray-800 font-semibold break-all leading-tight mt-1 select-none pointer-events-none">${child.name}</span>
      `;

      // 雙擊開啟邏輯 (滑鼠)
      itemEl.addEventListener('dblclick', () => {
        if (child.type === 'dir') {
          navigationHistory.push(currentPath);
          const newPath = currentPath === 'C:' ? `C:\\${key}` : `${currentPath}\\${key}`;
          updateMycompToolbar(newPath);
          renderVirtualDir(newPath, child);
        } else if (child.type === 'file') {
          // fetch 本機真實檔案 (支援中文檔名編碼)
          fetch(encodeURI(child.localPath))
            .then(res => res.text())
            .then(content => {
              openNotepadWithContent(child.name, content);
            })
            .catch(err => {
              console.error('無法讀取本機 note.txt：', err);
              openNotepadWithContent(child.name, child.content || '');
            });
        } else if (child.type === 'image') {
          // 開啟小畫家並繪製該圖
          openWindow('win-paint');
          if (window.loadImgToPaint) {
            window.loadImgToPaint(encodeURI(child.localPath));
          }
        }
      });

      // 雙擊開啟邏輯 (觸碰螢幕)
      let lastTap = 0;
      itemEl.addEventListener('touchend', (e) => {
        const currentTime = new Date().getTime();
        const tapLength = currentTime - lastTap;
        if (tapLength < 300 && tapLength > 0) {
          e.preventDefault();
          if (child.type === 'dir') {
            navigationHistory.push(currentPath);
            const newPath = currentPath === 'C:' ? `C:\\${key}` : `${currentPath}\\${key}`;
            updateMycompToolbar(newPath);
            renderVirtualDir(newPath, child);
          } else if (child.type === 'file') {
            fetch(encodeURI(child.localPath))
              .then(res => res.text())
              .then(content => {
                openNotepadWithContent(child.name, content);
              })
              .catch(err => {
                openNotepadWithContent(child.name, child.content || '');
              });
          } else if (child.type === 'image') {
            openWindow('win-paint');
            if (window.loadImgToPaint) {
              window.loadImgToPaint(encodeURI(child.localPath));
            }
          }
        }
        lastTap = currentTime;
      });

      grid.appendChild(itemEl);
    });

    mycompContent.appendChild(grid);
  }

  function openNotepadWithContent(filename, content) {
    const winNotepad = document.getElementById('win-notepad');
    if (!winNotepad) return;
    
    openWindow('win-notepad');
    
    const textarea = document.getElementById('notepad-textarea');
    if (textarea) {
      // 先把修改前的舊文字存入撤銷歷史
      if (window.pushNotepadUndo) {
        window.pushNotepadUndo(textarea.value);
      }

      textarea.value = content;

      // 載入新內容後，也推入撤銷歷史
      if (window.pushNotepadUndo) {
        setTimeout(() => {
          window.pushNotepadUndo(content);
        }, 50);
      }

      textarea.dispatchEvent(new Event('input'));
    }

    const titleText = winNotepad.querySelector('.title-text');
    if (titleText) {
      titleText.innerText = `${filename} - 記事本`;
    }
  }

  function enterDiskC() {
    navigationHistory.push('root');
    updateMycompToolbar('C:');
    renderVirtualDir('C:', virtualFS['C:']);
  }

  function bindDiskCEvent() {
    const diskC = document.getElementById('mycomp-disk-c');
    if (diskC) {
      diskC.addEventListener('dblclick', enterDiskC);
      
      let lastTap = 0;
      diskC.addEventListener('touchend', (e) => {
        const currentTime = new Date().getTime();
        const tapLength = currentTime - lastTap;
        if (tapLength < 300 && tapLength > 0) {
          e.preventDefault();
          enterDiskC();
        }
        lastTap = currentTime;
      });
    }
  }

  bindDiskCEvent();

  if (mycompBackBtn) {
    mycompBackBtn.addEventListener('click', () => {
      if (navigationHistory.length === 0) return;
      const prevPath = navigationHistory.pop();
      
      if (prevPath === 'root') {
        mycompContent.innerHTML = initialMyCompHtml;
        updateMycompToolbar('root');
        bindDiskCEvent();
      } else {
        updateMycompToolbar(prevPath);
        let node = virtualFS['C:'];
        if (prevPath !== 'C:') {
          const parts = prevPath.split('\\').slice(1);
          parts.forEach(p => {
            node = node.children[p];
          });
        }
        renderVirtualDir(prevPath, node);
      }
    });
  }

  window.openWindow = openWindow;
});
