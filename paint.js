// ================= 經典小畫家 核心繪圖邏輯 =================

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('paint-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // ================= 復原 (Undo) 與 重做 (Redo) 核心邏輯 =================
  const undoStack = [];
  const redoStack = [];
  const maxHistory = 30;

  function pushUndoState() {
    try {
      const state = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStack.push(state);
      if (undoStack.length > maxHistory) {
        undoStack.shift();
      }
      redoStack.length = 0;
    } catch (e) {
      console.warn("無法儲存畫布歷史快照 (畫布可能已被跨域圖片污染)：", e);
    }
  }

  function paintUndo() {
    try {
      if (undoStack.length === 0) return;
      const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      redoStack.push(current);

      const prev = undoStack.pop();
      ctx.putImageData(prev, 0, 0);
    } catch (e) {
      console.warn("無法執行撤銷 (畫布可能已被跨域圖片污染)：", e);
    }
  }

  function paintRedo() {
    try {
      if (redoStack.length === 0) return;
      const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStack.push(current);

      const next = redoStack.pop();
      ctx.putImageData(next, 0, 0);
    } catch (e) {
      console.warn("無法執行重做 (畫布可能已被跨域圖片污染)：", e);
    }
  }

  // 設定畫布預設狀態
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 儲存初始畫布狀態
  pushUndoState();

  // 暴露全域 API 用以從小畫家外部加載圖片
  window.loadImgToPaint = function(url) {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      // 載入前，儲存歷史狀態
      pushUndoState();

      const maxW = 800;
      const maxH = 600;
      let targetW = img.width || 480;
      let targetH = img.height || 340;
      
      if (targetW > maxW) {
        targetH = (maxW / targetW) * targetH;
        targetW = maxW;
      }
      if (targetH > maxH) {
        targetW = (maxH / targetH) * targetW;
        targetH = maxH;
      }

      const container = document.getElementById('paint-canvas-container');
      if (container) {
        container.style.width = `${targetW}px`;
        container.style.height = `${targetH}px`;
        canvas.width = targetW;
        canvas.height = targetH;
      }
      
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const sizeStatus = document.getElementById('paint-status-size');
      if (sizeStatus) {
        sizeStatus.innerText = `畫布大小: ${canvas.width}x${canvas.height} 像素`;
      }
    };
  };

  // 繪圖狀態變數
  let isDrawing = false;
  let startX = 0;
  let startY = 0;
  let currentTool = 'pencil'; // 預設鉛筆
  
  let fgColor = '#000000'; // 前景色 (左鍵)
  let bgColor = '#ffffff'; // 背景色 (右鍵)
  
  let brushSize = 6;
  let eraserSize = 16;
  let sprayRadius = 10;
  
  // 保存拉伸形狀時的臨時畫布快照
  let snapshot = null;

  // 1. 調色盤 (Palette) 綁定邏輯
  const fgPreview = document.getElementById('paint-preview-fg');
  const bgPreview = document.getElementById('paint-preview-bg');
  const colorBoxes = document.querySelectorAll('.paint-color-box');

  // 更新前後景疊加色展示
  function updateColorPreview() {
    if (fgPreview) fgPreview.style.backgroundColor = fgColor;
    if (bgPreview) bgPreview.style.backgroundColor = bgColor;
  }
  updateColorPreview();

  colorBoxes.forEach(box => {
    // 獲取該色塊代表的顏色
    const color = box.getAttribute('data-color');
    
    // 監聽滑鼠左鍵點選 (設定前景色)
    box.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (e.button === 0) { // 左鍵
        fgColor = color;
      } else if (e.button === 2) { // 右鍵
        bgColor = color;
      }
      updateColorPreview();
    });

    // 阻擋色塊上的右鍵瀏覽器預設選單
    box.addEventListener('contextmenu', e => e.preventDefault());
  });


  // 2. 工具箱 (Toolbox) 切換邏輯
  const toolBtns = document.querySelectorAll('.paint-tool-btn');
  const optionPanels = {
    brush: document.getElementById('paint-option-brush'),
    eraser: document.getElementById('paint-option-eraser'),
    shape: document.getElementById('paint-option-shape')
  };

  // 隱藏所有工具選項面板
  function hideAllOptions() {
    Object.values(optionPanels).forEach(panel => {
      if (panel) panel.classList.add('hidden');
    });
  }

  // 切換工具
  function selectTool(toolName) {
    currentTool = toolName;
    
    // 更新按鈕樣式 (選中者為凹陷樣式)
    toolBtns.forEach(btn => {
      if (btn.getAttribute('data-tool') === toolName) {
        btn.classList.add('active-pressed');
      } else {
        btn.classList.remove('active-pressed');
      }
    });

    // 切換左側下方的選項面板
    hideAllOptions();
    if (toolName === 'brush') {
      if (optionPanels.brush) optionPanels.brush.classList.remove('hidden');
    } else if (toolName === 'eraser') {
      if (optionPanels.eraser) optionPanels.eraser.classList.remove('hidden');
    } else if (['line', 'rect', 'ellipse'].includes(toolName)) {
      if (optionPanels.shape) optionPanels.shape.classList.remove('hidden');
    }
  }

  toolBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tool = btn.getAttribute('data-tool');
      selectTool(tool);
    });
  });

  // 預設選取鉛筆
  selectTool('pencil');

  // 刷子大小切換
  const brushSizeOptions = document.querySelectorAll('.brush-size-opt');
  brushSizeOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      brushSize = parseInt(opt.getAttribute('data-size')) || 6;
      brushSizeOptions.forEach(o => o.classList.remove('bg-blue-800', 'text-white'));
      opt.classList.add('bg-blue-800', 'text-white');
    });
  });

  // 橡皮擦大小切換
  const eraserSizeOptions = document.querySelectorAll('.eraser-size-opt');
  eraserSizeOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      eraserSize = parseInt(opt.getAttribute('data-size')) || 16;
      eraserSizeOptions.forEach(o => o.classList.remove('bg-blue-800', 'text-white'));
      opt.classList.add('bg-blue-800', 'text-white');
    });
  });

  // 繪製形狀填滿模式 (空心 vs 實心)
  let shapeFillMode = 'stroke'; // 預設空心
  const shapeModeOptions = document.querySelectorAll('.shape-mode-opt');
  shapeModeOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      shapeFillMode = opt.getAttribute('data-mode') || 'stroke';
      shapeModeOptions.forEach(o => o.classList.remove('bg-blue-800', 'text-white'));
      opt.classList.add('bg-blue-800', 'text-white');
    });
  });


  // 3. 核心繪圖事件 (Pencil, Brush, Eraser, Spray, Shape)
  let sprayTimer = null;
  let mouseX = 0, mouseY = 0;

  // 獲取 Canvas 內的座標位置
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    // 考慮 CSS 縮放拉伸畫布的比例
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.floor((e.clientX - rect.left) * scaleX),
      y: Math.floor((e.clientY - rect.top) * scaleY)
    };
  }

  // --- 共同繪圖事件核心邏輯 ---
  function handleStart(x, y, isRightClick) {
    pushUndoState();

    startX = x;
    startY = y;
    mouseX = x;
    mouseY = y;
    isDrawing = true;

    try {
      snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch (e) {
      snapshot = null;
      console.warn("無法取得拉伸預覽快照 (畫布可能已被跨域圖片污染)：", e);
    }

    // 設定繪圖色彩
    const drawColor = isRightClick ? bgColor : fgColor;
    ctx.strokeStyle = drawColor;
    ctx.fillStyle = drawColor;

    if (currentTool === 'pencil') {
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, startY);
      ctx.stroke();
    } else if (currentTool === 'brush') {
      ctx.lineWidth = brushSize;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, startY);
      ctx.stroke();
    } else if (currentTool === 'eraser') {
      // 橡皮擦永遠使用背景色擦除
      ctx.strokeStyle = bgColor;
      ctx.fillStyle = bgColor;
      ctx.lineWidth = eraserSize;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, startY);
      ctx.stroke();
    } else if (currentTool === 'spray') {
      sprayTimer = setInterval(() => {
        sprayPaint(mouseX, mouseY, drawColor);
      }, 25);
    } else if (currentTool === 'fill') {
      const fillColorRgb = hexToRgb(drawColor);
      floodFill(startX, startY, fillColorRgb);
      isDrawing = false; // 點擊一下即填滿
    }
  }

  function handleMove(x, y) {
    if (!isDrawing) return;
    mouseX = x;
    mouseY = y;

    if (currentTool === 'pencil' || currentTool === 'brush' || currentTool === 'eraser') {
      ctx.lineTo(mouseX, mouseY);
      ctx.stroke();
    } else if (['line', 'rect', 'ellipse'].includes(currentTool)) {
      if (snapshot) {
        ctx.putImageData(snapshot, 0, 0);
      }
      ctx.beginPath();
      
      if (currentTool === 'line') {
        ctx.lineWidth = brushSize;
        ctx.moveTo(startX, startY);
        ctx.lineTo(mouseX, mouseY);
        ctx.stroke();
      } else if (currentTool === 'rect') {
        ctx.lineWidth = brushSize;
        const w = mouseX - startX;
        const h = mouseY - startY;
        if (shapeFillMode === 'stroke') {
          ctx.strokeRect(startX, startY, w, h);
        } else {
          ctx.fillRect(startX, startY, w, h);
        }
      } else if (currentTool === 'ellipse') {
        ctx.lineWidth = brushSize;
        const rx = Math.abs(mouseX - startX) / 2;
        const ry = Math.abs(mouseY - startY) / 2;
        const cx = startX + (mouseX - startX) / 2;
        const cy = startY + (mouseY - startY) / 2;
        
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        if (shapeFillMode === 'stroke') {
          ctx.stroke();
        } else {
          ctx.fill();
        }
      }
    }
  }

  function handleEnd() {
    if (!isDrawing) return;
    isDrawing = false;
    if (sprayTimer) {
      clearInterval(sprayTimer);
      sprayTimer = null;
    }
    ctx.beginPath(); // 結束路徑
  }

  // --- 1. 滑鼠事件監聽 ---
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    const coords = getCanvasCoords(e);
    handleStart(coords.x, coords.y, e.button === 2);
  });

  canvas.addEventListener('mousemove', (e) => {
    const coords = getCanvasCoords(e);
    handleMove(coords.x, coords.y);
  });

  canvas.addEventListener('mouseup', handleEnd);
  canvas.addEventListener('mouseleave', handleEnd);

  // --- 2. 螢幕觸碰 (Touch) 事件監聽 ---
  function getTouchCoords(e) {
    if (!e.touches || e.touches.length === 0) return { x: 0, y: 0 };
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.floor((touch.clientX - rect.left) * scaleX),
      y: Math.floor((touch.clientY - rect.top) * scaleY)
    };
  }

  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const coords = getTouchCoords(e);
    handleStart(coords.x, coords.y, false); // 觸控繪圖默認左鍵 (前景色)
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const coords = getTouchCoords(e);
    handleMove(coords.x, coords.y);
  }, { passive: false });

  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    handleEnd();
  }, { passive: false });

  // 阻擋畫布上的右鍵預設選單
  canvas.addEventListener('contextmenu', e => e.preventDefault());


  // 4. 噴槍 (Airbrush) 顆粒繪製邏輯
  function sprayPaint(x, y, color) {
    ctx.fillStyle = color;
    // 每次定時隨機噴灑 12 個小點點，模擬水氣噴頭
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * sprayRadius;
      const sx = Math.floor(x + Math.cos(angle) * radius);
      const sy = Math.floor(y + Math.sin(angle) * radius);
      
      // 限制不超出畫布邊界
      if (sx >= 0 && sx < canvas.width && sy >= 0 && sy < canvas.height) {
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
  }


  // 5. 油漆桶 Flood Fill BFS 演算法
  function hexToRgb(hex) {
    hex = hex.replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex.split('').map(c => c + c).join('');
    }
    const num = parseInt(hex, 16);
    return [
      (num >> 16) & 255,
      (num >> 8) & 255,
      num & 255
    ];
  }

  function floodFill(startX, startY, fillColorRgb) {
    const width = canvas.width;
    const height = canvas.height;
    let imgData;
    try {
      imgData = ctx.getImageData(0, 0, width, height);
    } catch (e) {
      console.error("油漆桶填充失敗 (畫布被跨域圖片污染)：", e);
      return;
    }
    const data = imgData.data;

    const startIdx = (startY * width + startX) * 4;
    const startR = data[startIdx];
    const startG = data[startIdx + 1];
    const startB = data[startIdx + 2];
    const startA = data[startIdx + 3];

    const fillR = fillColorRgb[0];
    const fillG = fillColorRgb[1];
    const fillB = fillColorRgb[2];
    const fillA = 255;

    // 起點顏色已是填滿色時直接返回，防止無窮迴圈
    if (startR === fillR && startG === fillG && startB === fillB && startA === fillA) {
      return;
    }

    function matchStartColor(idx) {
      return data[idx] === startR &&
             data[idx + 1] === startG &&
             data[idx + 2] === startB &&
             data[idx + 3] === startA;
    }

    function colorPixel(idx) {
      data[idx] = fillR;
      data[idx + 1] = fillG;
      data[idx + 2] = fillB;
      data[idx + 3] = fillA;
    }

    // BFS 佇列 (存放座標)
    const queue = [[startX, startY]];
    
    while (queue.length > 0) {
      const [x, y] = queue.shift();
      const idx = (y * width + x) * 4;

      if (matchStartColor(idx)) {
        colorPixel(idx);

        // 搜尋上下左右
        if (x > 0) queue.push([x - 1, y]);
        if (x < width - 1) queue.push([x + 1, y]);
        if (y > 0) queue.push([x, y - 1]);
        if (y < height - 1) queue.push([x, y + 1]);
      }
    }
    // 將修改後的顏色資料回寫至 Canvas
    ctx.putImageData(imgData, 0, 0);
  }


  // 6. 檔案選單功能 (新檔與儲存下載)
  const menuClear = document.getElementById('paint-menu-clear');
  const menuSave = document.getElementById('paint-menu-save');

  // 清除畫布
  if (menuClear) {
    menuClear.addEventListener('click', () => {
      if (confirm('確定要清除畫布，重新開始嗎？')) {
        pushUndoState();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    });
  }

  // 下載儲存為 PNG
  if (menuSave) {
    menuSave.addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = 'mypaint.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }

  // 7. 畫布調整大小邏輯
  const container = document.getElementById('paint-canvas-container');
  const handleR = document.getElementById('paint-handle-r');
  const handleB = document.getElementById('paint-handle-b');
  const handleSE = document.getElementById('paint-handle-se');

  let isResizingCanvas = false;
  let resizeDirection = '';
  let originalCanvasWidth = 0;
  let originalCanvasHeight = 0;
  let resizeStartX = 0;
  let resizeStartY = 0;
  let canvasSnapshot = null;

  function startCanvasResize(e, direction) {
    e.preventDefault();
    e.stopPropagation();
    
    // 拉伸前，將當前畫面存入撤銷歷史
    pushUndoState();

    isResizingCanvas = true;
    resizeDirection = direction;
    originalCanvasWidth = container.clientWidth;
    originalCanvasHeight = container.clientHeight;
    resizeStartX = e.clientX;
    resizeStartY = e.clientY;

    // 保存當前畫布內容快照
    canvasSnapshot = document.createElement('canvas');
    canvasSnapshot.width = canvas.width;
    canvasSnapshot.height = canvas.height;
    const snapshotCtx = canvasSnapshot.getContext('2d');
    snapshotCtx.drawImage(canvas, 0, 0);

    document.addEventListener('mousemove', resizeCanvas);
    document.addEventListener('mouseup', stopResizeCanvas);
  }

  function resizeCanvas(e) {
    if (!isResizingCanvas) return;
    const deltaX = e.clientX - resizeStartX;
    const deltaY = e.clientY - resizeStartY;

    let newWidth = originalCanvasWidth;
    let newHeight = originalCanvasHeight;

    if (resizeDirection === 'r' || resizeDirection === 'se') {
      newWidth = Math.max(100, originalCanvasWidth + deltaX);
    }
    if (resizeDirection === 'b' || resizeDirection === 'se') {
      newHeight = Math.max(100, originalCanvasHeight + deltaY);
    }

    container.style.width = `${newWidth}px`;
    container.style.height = `${newHeight}px`;

    const sizeStatus = document.getElementById('paint-status-size');
    if (sizeStatus) {
      sizeStatus.innerText = `畫布大小: ${newWidth}x${newHeight} 像素`;
    }
  }

  function stopResizeCanvas(e) {
    if (!isResizingCanvas) return;
    isResizingCanvas = false;

    document.removeEventListener('mousemove', resizeCanvas);
    document.removeEventListener('mouseup', stopResizeCanvas);

    const finalWidth = container.clientWidth;
    const finalHeight = container.clientHeight;

    canvas.width = finalWidth;
    canvas.height = finalHeight;

    // 用白色填充新畫布，再把舊畫布畫上
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, finalWidth, finalHeight);
    ctx.drawImage(canvasSnapshot, 0, 0);

    // 重新設定繪圖上下文狀態
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  if (handleR) handleR.addEventListener('mousedown', (e) => startCanvasResize(e, 'r'));
  if (handleB) handleB.addEventListener('mousedown', (e) => startCanvasResize(e, 'b'));
  if (handleSE) handleSE.addEventListener('mousedown', (e) => startCanvasResize(e, 'se'));

  // 8. 編輯選單按鈕與快捷鍵 (Ctrl+Z/Ctrl+Y) 綁定
  const menuUndo = document.getElementById('paint-menu-undo');
  const menuRedo = document.getElementById('paint-menu-redo');

  if (menuUndo) menuUndo.addEventListener('click', paintUndo);
  if (menuRedo) menuRedo.addEventListener('click', paintRedo);

  window.addEventListener('keydown', (e) => {
    const winPaint = document.getElementById('win-paint');
    const isPaintActive = winPaint && !winPaint.classList.contains('hidden');
    if (isPaintActive) {
      const activeEl = document.activeElement;
      const isInputFocused = activeEl && (activeEl.tagName.toLowerCase() === 'textarea' || activeEl.tagName.toLowerCase() === 'input');
      if (!isInputFocused) {
        if (e.ctrlKey && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          paintUndo();
        }
        if (e.ctrlKey && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          paintRedo();
        }
      }
    }
  });
});
