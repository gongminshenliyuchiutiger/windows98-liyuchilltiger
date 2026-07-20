// ================= 經典螢幕保護程式 (Screensaver) 核心邏輯 =================

document.addEventListener('DOMContentLoaded', () => {
  // 建立全螢幕 Screensaver DOM 容器
  const screensaverContainer = document.createElement('div');
  screensaverContainer.id = 'screensaver-container';
  screensaverContainer.className = 'fixed inset-0 w-screen h-screen bg-black z-[99999] hidden cursor-none';
  
  const canvas = document.createElement('canvas');
  canvas.id = 'screensaver-canvas';
  canvas.className = 'w-full h-full block';
  screensaverContainer.appendChild(canvas);
  document.body.appendChild(screensaverContainer);

  const ctx = canvas.getContext('2d');

  // 螢幕保護程式設定狀態
  let idleTime = 0;
  let idleLimit = 60; // 預設 60 秒閒置自動開啟
  let isScreensaverActive = false;
  let currentType = 'starfield'; // 預設 'starfield' 星空，可選 'mystify' 彩線
  let animationId = null;

  // 調整 Canvas 解析度以適應螢幕大小
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // --- 1. 3D 星空飄散 (Starfield) 屏保邏輯 ---
  const stars = [];
  const numStars = 280;

  function initStars() {
    stars.length = 0;
    for (let i = 0; i < numStars; i++) {
      stars.push({
        x: (Math.random() - 0.5) * 1000,
        y: (Math.random() - 0.5) * 1000,
        z: Math.random() * 1000
      });
    }
  }

  function drawStarfield() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'; // 輕微殘影效果
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    stars.forEach(star => {
      // 星星往觀眾前進，z 軸減少
      star.z -= 8;
      
      // 若星體已飛越觀眾，重設至遠處
      if (star.z <= 0) {
        star.x = (Math.random() - 0.5) * 1000;
        star.y = (Math.random() - 0.5) * 1000;
        star.z = 1000;
      }

      // 透視投影
      const px = (star.x / star.z) * cx + cx;
      const py = (star.y / star.z) * cy + cy;

      // 超出邊界重設
      if (px < 0 || px > canvas.width || py < 0 || py > canvas.height) {
        star.z = 1000;
      } else {
        // 大小和亮度隨距離變大
        const size = (1 - star.z / 1000) * 4;
        const colorVal = Math.floor((1 - star.z / 1000) * 255);
        ctx.fillStyle = `rgb(${colorVal}, ${colorVal}, ${colorVal})`;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    if (isScreensaverActive && currentType === 'starfield') {
      animationId = requestAnimationFrame(drawStarfield);
    }
  }

  // --- 2. 三維飄逸彩線 (Mystify) 屏保邏輯 ---
  const lines = [];
  const numLines = 4;

  function initMystify() {
    lines.length = 0;
    const colors = ['#ff00ff', '#00ffff', '#ffff00', '#00ff00'];
    for (let i = 0; i < numLines; i++) {
      lines.push({
        points: [
          { x: Math.random() * canvas.width, y: Math.random() * canvas.height, dx: (Math.random() - 0.5) * 6, dy: (Math.random() - 0.5) * 6 },
          { x: Math.random() * canvas.width, y: Math.random() * canvas.height, dx: (Math.random() - 0.5) * 6, dy: (Math.random() - 0.5) * 6 }
        ],
        history: [],
        color: colors[i % colors.length]
      });
    }
  }

  function drawMystify() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    lines.forEach(line => {
      // 更新控制點座標
      line.points.forEach(pt => {
        pt.x += pt.dx;
        pt.y += pt.dy;

        // 碰撞邊界反彈
        if (pt.x <= 0 || pt.x >= canvas.width) pt.dx *= -1;
        if (pt.y <= 0 || pt.y >= canvas.height) pt.dy *= -1;
      });

      // 保存軌跡歷史
      line.history.push([
        { x: line.points[0].x, y: line.points[0].y },
        { x: line.points[1].x, y: line.points[1].y }
      ]);

      // 限制軌跡數量 (維持在 12 條線以內，製造拖尾感)
      if (line.history.length > 12) {
        line.history.shift();
      }

      // 繪製軌跡
      line.history.forEach((pts, index) => {
        const opacity = (index + 1) / line.history.length;
        ctx.strokeStyle = line.color;
        ctx.globalAlpha = opacity;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1.0;
    });

    if (isScreensaverActive && currentType === 'mystify') {
      animationId = requestAnimationFrame(drawMystify);
    }
  }

  // --- 3. 吉祥物反彈 (Mascot Bounce) 屏保邏輯 ---
  const mascotImg = new Image();
  mascotImg.src = 'image/LiyuChillGuy.svg';

  let mascot = {
    x: 100,
    y: 100,
    w: 140, 
    h: 140,
    dx: 4.5,
    dy: 4.5
  };

  // 泡泡粒子陣列
  const bubbles = [];
  const numBubbles = 18;
  let bgHue = 0; // 色彩光波的色調值

  // 泡泡初始化
  function initBubbles() {
    bubbles.length = 0;
    for (let i = 0; i < numBubbles; i++) {
      bubbles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 25 + 8, // 半徑 8 ~ 33
        dx: (Math.random() - 0.5) * 1.5,
        dy: -(Math.random() * 1.0 + 0.5), // 向上漂移
        hue: Math.random() * 360,
        alpha: Math.random() * 0.15 + 0.12 // 半透明
      });
    }
  }

  // 繪製動態色彩光波背景
  function drawBackgroundWave() {
    bgHue = (bgHue + 0.15) % 360;
    
    // 建立緩慢浮動的放射狀漸層
    const cx = canvas.width / 2 + Math.sin(bgHue * 0.015) * 250;
    const cy = canvas.height / 2 + Math.cos(bgHue * 0.02) * 180;
    
    const grad = ctx.createRadialGradient(
      cx, cy, 50,
      canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height)
    );
    
    // 漸層色調流動
    grad.addColorStop(0, `hsla(${bgHue}, 50%, 12%, 1)`); // 漸變光波中心
    grad.addColorStop(0.5, `hsla(${(bgHue + 80) % 360}, 50%, 6%, 1)`);
    grad.addColorStop(1, '#000000'); // 外圍漸變回黑色
    
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // 繪製半透明彩色高光泡泡
  function drawBubbles() {
    bubbles.forEach(b => {
      // 物理移動
      b.x += b.dx;
      b.y += b.dy;

      // 左右碰壁反彈
      if (b.x - b.r <= 0 || b.x + b.r >= canvas.width) {
        b.dx *= -1;
      }
      // 越過頂部後從底部重新出現
      if (b.y + b.r < 0) {
        b.y = canvas.height + b.r;
        b.x = Math.random() * canvas.width;
      }

      // 泡泡內層漸層 (高光立體感)
      const bubGrad = ctx.createRadialGradient(
        b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1,
        b.x, b.y, b.r
      );
      bubGrad.addColorStop(0, `rgba(255, 255, 255, ${b.alpha + 0.25})`); // 高光亮點
      bubGrad.addColorStop(0.3, `hsla(${b.hue}, 85%, 70%, ${b.alpha})`);
      bubGrad.addColorStop(0.8, `hsla(${(b.hue + 60) % 360}, 85%, 45%, ${b.alpha * 0.4})`);
      bubGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = bubGrad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      // 泡泡的細白外框
      ctx.strokeStyle = `rgba(255, 255, 255, ${b.alpha * 0.45})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }

  function initMascot() {
    // 依據吉祥物 SVG 的原始比例，進行等比例縮放 (以高度 140px 為基準)
    if (mascotImg.naturalWidth && mascotImg.naturalHeight) {
      const ratio = mascotImg.naturalWidth / mascotImg.naturalHeight;
      mascot.h = 140;
      mascot.w = 140 * ratio;
    } else {
      mascot.w = 140;
      mascot.h = 140;
    }

    mascot.x = Math.random() * (canvas.width - mascot.w - 100) + 50;
    mascot.y = Math.random() * (canvas.height - mascot.h - 100) + 50;
    mascot.dx = (Math.random() > 0.5 ? 1 : -1) * (3.5 + Math.random() * 1.5);
    mascot.dy = (Math.random() > 0.5 ? 1 : -1) * (3.5 + Math.random() * 1.5);
  }

  function drawMascotBounce() {
    // 1. 繪製動態變色光波背景
    drawBackgroundWave();

    // 2. 繪製漂浮的高光氣泡
    drawBubbles();

    // 3. 更新吉祥物位置
    mascot.x += mascot.dx;
    mascot.y += mascot.dy;

    // 吉祥物碰壁反彈與修正
    if (mascot.x <= 0 || mascot.x + mascot.w >= canvas.width) {
      mascot.dx *= -1;
      mascot.x = mascot.x <= 0 ? 0 : canvas.width - mascot.w;
    }
    if (mascot.y <= 0 || mascot.y + mascot.h >= canvas.height) {
      mascot.dy *= -1;
      mascot.y = mascot.y <= 0 ? 0 : canvas.height - mascot.h;
    }

    // 4. 繪製等比例吉祥物
    if (mascotImg.complete) {
      ctx.drawImage(mascotImg, mascot.x, mascot.y, mascot.w, mascot.h);
    } else {
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(mascot.x + mascot.w / 2, mascot.y + mascot.h / 2, 40, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isScreensaverActive && currentType === 'mascot') {
      animationId = requestAnimationFrame(drawMascotBounce);
    }
  }

  // --- 4. 屏保啟動與關閉控制 ---
  window.startScreensaver = function(type) {
    const targetType = type || currentType;
    if (targetType === 'none') {
      isScreensaverActive = false;
      return;
    }
    if (isScreensaverActive) return;
    isScreensaverActive = true;
    currentType = targetType;

    screensaverContainer.classList.remove('hidden');
    resizeCanvas();

    if (currentType === 'starfield') {
      initStars();
      drawStarfield();
    } else if (currentType === 'mystify') {
      initMystify();
      drawMystify();
    } else if (currentType === 'mascot') {
      initBubbles();
      initMascot();
      drawMascotBounce();
    }
  };

  window.stopScreensaver = function() {
    if (!isScreensaverActive) return;
    isScreensaverActive = false;
    
    // 停止動畫
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    // 隱藏容器
    screensaverContainer.classList.add('hidden');
    idleTime = 0; // 重置閒置時間
  };

  // --- 4. 閒置檢測 (超時啟動) ---
  // 每秒累加一次閒置時間
  setInterval(() => {
    if (currentType === 'none' || idleLimit === 0 || isScreensaverActive) return; // 設為「無」時不啟動
    idleTime++;
    if (idleTime >= idleLimit) {
      window.startScreensaver(currentType);
    }
  }, 1000);

  // 滑鼠移動、鍵盤敲擊、點擊時退出屏保並重設計時器
  function resetIdleTimer() {
    idleTime = 0;
    if (isScreensaverActive) {
      window.stopScreensaver();
    }
  }

  // 監聽各種互動
  document.addEventListener('mousemove', resetIdleTimer);
  document.addEventListener('mousedown', resetIdleTimer);
  document.addEventListener('keydown', resetIdleTimer);
  document.addEventListener('touchstart', resetIdleTimer);

  // 暴露配置給全域 (方便顯示內容視窗調用)
  window.setScreensaverConfig = function(type, timeoutSeconds) {
    currentType = type;
    idleLimit = timeoutSeconds;
    idleTime = 0;
  };
});
