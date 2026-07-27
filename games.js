// Windows 98 Minesweeper Game Logic

document.addEventListener('DOMContentLoaded', () => {
  let rows = 9;
  let cols = 9;
  let mineCount = 10;
  let flags = 0;
  let timerVal = 0;
  let timerId = null;
  let isGameOver = false;
  let isFirstClick = true;
  let grid = []; // 儲存格子資料二維陣列: { r, c, isMine: bool, isRevealed: bool, isFlagged: 0/1/2 (0:無, 1:旗, 2:?), neighborMines: int }

  const mineGrid = document.getElementById('mine-grid');
  const mineCountDisplay = document.getElementById('mine-mine-count');
  const timerDisplay = document.getElementById('mine-timer');
  const faceBtn = document.getElementById('mine-face-btn');

  // 初始化遊戲
  function initGame(newRows = 9, newCols = 9, newMineCount = 10) {
    rows = newRows;
    cols = newCols;
    mineCount = newMineCount;
    flags = 0;
    timerVal = 0;
    isGameOver = false;
    isFirstClick = true;
    
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    
    // 更新面版與表情
    faceBtn.textContent = '😊';
    updateMineCountDisplay();
    updateTimerDisplay();

    // 建立雷區網格樣式
    mineGrid.innerHTML = '';
    mineGrid.style.display = 'grid';
    mineGrid.style.gridTemplateColumns = `repeat(${cols}, 24px)`;
    mineGrid.style.gridTemplateRows = `repeat(${rows}, 24px)`;

    // 初始化資料矩陣
    grid = [];
    for (let r = 0; r < rows; r++) {
      grid[r] = [];
      for (let c = 0; c < cols; c++) {
        grid[r][c] = {
          r,
          c,
          isMine: false,
          isRevealed: false,
          isFlagged: 0, // 0:無, 1:旗子, 2:問號
          neighborMines: 0
        };

        // 建立 DOM 元素
        const cell = document.createElement('div');
        cell.id = `cell-${r}-${c}`;
        cell.className = 'mine-btn unrevealed cursor-pointer select-none';
        
        // 綁定點擊事件
        cell.addEventListener('mousedown', (e) => handleCellMouseDown(e, r, c));
        cell.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
        }); // 停用右鍵選單並阻止冒泡至桌面選單

        mineGrid.appendChild(cell);
      }
    }
    // 暴露給全域以支援 XYZZY 透視彩蛋
    window.minesweeperGrid = grid;
    window.minesweeperRows = rows;
    window.minesweeperCols = cols;
  }

  // 避免踩地雷視窗區域彈出桌面右鍵選單
  const winMinesweeper = document.getElementById('win-minesweeper');
  if (winMinesweeper) {
    winMinesweeper.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  // 鋪設地雷 (避開第一次點擊的格子及其周圍，提升遊戲體驗)
  function placeMines(startRow, startCol) {
    let minesPlaced = 0;
    while (minesPlaced < mineCount) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);

      // 確保不是地雷，且不在第一次點擊的周圍 3x3 區域內
      if (!grid[r][c].isMine && !(Math.abs(r - startRow) <= 1 && Math.abs(c - startCol) <= 1)) {
        grid[r][c].isMine = true;
        minesPlaced++;
      }
    }

    // 計算鄰近雷數
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!grid[r][c].isMine) {
          grid[r][c].neighborMines = countNeighborMines(r, c);
        }
      }
    }
  }

  // 計算鄰近地雷數
  function countNeighborMines(r, c) {
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          if (grid[nr][nc].isMine) count++;
        }
      }
    }
    return count;
  }

  // 更新地雷 LED 計數器
  function updateMineCountDisplay() {
    const leftMines = Math.max(0, mineCount - flags);
    mineCountDisplay.textContent = String(leftMines).padStart(3, '0');
  }

  // 更新計時器 LED
  function updateTimerDisplay() {
    timerDisplay.textContent = String(timerVal).padStart(3, '0');
  }

  // 啟動計時器
  function startTimer() {
    timerVal = 0;
    updateTimerDisplay();
    timerId = setInterval(() => {
      timerVal = Math.min(999, timerVal + 1);
      updateTimerDisplay();
    }, 1000);
  }

  // 處理按鍵按下 (經典踩地雷中，按下時臉部會變成 😮)
  function handleCellMouseDown(e, r, c) {
    if (isGameOver) return;
    
    // 同時按下左右鍵 (e.buttons === 3) 或中鍵 (e.button === 1)，觸發雙擊快速開區
    if ((e.buttons === 3) || (e.button === 1)) {
      faceBtn.textContent = '😮';
      highlightNeighbors(r, c, true);

      const mouseUpHandler = () => {
        faceBtn.textContent = '😊';
        highlightNeighbors(r, c, false);
        chordCell(r, c);
        document.removeEventListener('mouseup', mouseUpHandler);
      };
      document.addEventListener('mouseup', mouseUpHandler);
      return;
    }
    
    // 滑鼠右鍵 (e.button === 2) 且無雙鍵同擊
    if (e.button === 2) {
      toggleFlag(r, c);
      return;
    }

    // 滑鼠左鍵 (e.button === 0) 且無 Flag
    if (e.button === 0 && grid[r][c].isFlagged !== 1) {
      faceBtn.textContent = '😮';
      
      const mouseUpHandler = (evt) => {
        if (evt.button === 0) {
          faceBtn.textContent = '😊';
          revealCell(r, c);
          document.removeEventListener('mouseup', mouseUpHandler);
        }
      };
      document.addEventListener('mouseup', mouseUpHandler);
    }
  }

  // 點開格子
  function revealCell(r, c) {
    if (isGameOver) return;
    const cellData = grid[r][c];
    if (cellData.isRevealed || cellData.isFlagged === 1) return;

    // 第一次點擊：鋪設地雷並啟動計時器
    if (isFirstClick) {
      isFirstClick = false;
      placeMines(r, c);
      startTimer();
    }

    cellData.isRevealed = true;
    const cellEl = document.getElementById(`cell-${r}-${c}`);
    cellEl.classList.remove('unrevealed');
    cellEl.classList.add('revealed');

    if (cellData.isMine) {
      // 踩雷，遊戲結束
      gameOver(r, c);
      return;
    }

    // 顯示鄰近雷數
    if (cellData.neighborMines > 0) {
      cellEl.textContent = cellData.neighborMines;
      cellEl.classList.add(`mine-${cellData.neighborMines}`);
    } else {
      // 遞迴點開周圍空格 (Flood fill)
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            if (!grid[nr][nc].isRevealed) {
              revealCell(nr, nc);
            }
          }
        }
      }
    }

    checkWin();
  }

  // 切換旗子 / 問號
  function toggleFlag(r, c) {
    if (isGameOver) return;
    const cellData = grid[r][c];
    if (cellData.isRevealed) return;

    const cellEl = document.getElementById(`cell-${r}-${c}`);

    if (cellData.isFlagged === 0) {
      // 無 -> 旗子
      cellData.isFlagged = 1;
      flags++;
      cellEl.innerHTML = `
        <svg viewBox="0 0 16 16" class="w-4 h-4 mx-auto">
          <line x1="8" y1="2" x2="8" y2="14" stroke="#000" stroke-width="1.5"/>
          <polygon points="8,2 8,8 2,5" fill="red"/>
          <rect x="5" y="12" width="6" height="2" fill="#000"/>
        </svg>
      `;
    } else if (cellData.isFlagged === 1) {
      // 旗子 -> 問號
      cellData.isFlagged = 2;
      flags--;
      cellEl.innerHTML = '<span class="text-black font-bold">?</span>';
    } else {
      // 問號 -> 無
      cellData.isFlagged = 0;
      cellEl.innerHTML = '';
    }

    updateMineCountDisplay();
  }

  // 經典功能：左右鍵雙擊快速開區 (Chord)
  function chordCell(r, c) {
    const cellData = grid[r][c];
    if (!cellData.isRevealed || cellData.neighborMines === 0) return;

    // 計算周圍已插旗數
    let flagCount = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          if (grid[nr][nc].isFlagged === 1) flagCount++;
        }
      }
    }

    // 若旗子數等於鄰近地雷數，自動點開剩餘未插旗的格子
    if (flagCount === cellData.neighborMines) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            if (!grid[nr][nc].isRevealed && grid[nr][nc].isFlagged !== 1) {
              revealCell(nr, nc);
            }
          }
        }
      }
    }
  }

  // 輔助：雙擊時高亮/壓下周圍格子
  function highlightNeighbors(r, c, pressDown) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          const neighbor = grid[nr][nc];
          if (!neighbor.isRevealed && neighbor.isFlagged === 0) {
            const cellEl = document.getElementById(`cell-${nr}-${nc}`);
            if (pressDown) {
              cellEl.classList.remove('unrevealed');
              cellEl.classList.add('revealed');
            } else {
              cellEl.classList.remove('revealed');
              cellEl.classList.add('unrevealed');
            }
          }
        }
      }
    }
  }

  // 檢查是否勝利
  function checkWin() {
    let unrevealedSafeCells = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!grid[r][c].isMine && !grid[r][c].isRevealed) {
          unrevealedSafeCells++;
        }
      }
    }

    if (unrevealedSafeCells === 0) {
      // 獲勝！
      isGameOver = true;
      clearInterval(timerId);
      faceBtn.textContent = '😎';
      
      // 自動將所有地雷格子插上紅旗
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c].isMine && grid[r][c].isFlagged !== 1) {
            grid[r][c].isFlagged = 1;
            const cellEl = document.getElementById(`cell-${r}-${c}`);
            cellEl.innerHTML = `
              <svg viewBox="0 0 16 16" class="w-4 h-4 mx-auto">
                <line x1="8" y1="2" x2="8" y2="14" stroke="#000" stroke-width="1.5"/>
                <polygon points="8,2 8,8 2,5" fill="red"/>
                <rect x="5" y="12" width="6" height="2" fill="#000"/>
              </svg>
            `;
          }
        }
      }
      flags = mineCount;
      updateMineCountDisplay();
      alert('恭喜你獲勝！順利排除所有地雷！');
    }
  }

  // 遊戲結束 (爆炸)
  function gameOver(explodedRow, explodedCol) {
    isGameOver = true;
    clearInterval(timerId);
    faceBtn.textContent = '😭';

    // 顯示所有地雷
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellEl = document.getElementById(`cell-${r}-${c}`);
        if (grid[r][c].isMine) {
          cellEl.classList.remove('unrevealed');
          cellEl.classList.add('revealed');
          
          if (r === explodedRow && c === explodedCol) {
            // 這顆是引爆點，背景標紅
            cellEl.style.backgroundColor = 'red';
          }
          
          // 繪製黑雷
          cellEl.innerHTML = `
            <svg viewBox="0 0 16 16" class="w-4.5 h-4.5 mx-auto">
              <circle cx="8" cy="8" r="4.5" fill="#000"/>
              <line x1="8" y1="2" x2="8" y2="14" stroke="#000" stroke-width="1.5"/>
              <line x1="2" y1="8" x2="14" y2="8" stroke="#000" stroke-width="1.5"/>
              <circle cx="6" cy="6" r="1" fill="#fff"/>
            </svg>
          `;
        } else if (grid[r][c].isFlagged === 1) {
          // 標錯的旗子 (畫一個紅叉在旗子上)
          cellEl.innerHTML = `
            <svg viewBox="0 0 16 16" class="w-4.5 h-4.5 mx-auto relative">
              <line x1="8" y1="2" x2="8" y2="14" stroke="#000" stroke-width="1"/>
              <polygon points="8,2 8,8 2,5" fill="red"/>
              <!-- 紅色大交叉 -->
              <line x1="2" y1="2" x2="14" y2="14" stroke="red" stroke-width="2"/>
              <line x1="14" y1="2" x2="2" y2="14" stroke="red" stroke-width="2"/>
            </svg>
          `;
        }
      }
    }
  }

  // 表情按鈕點擊重置
  faceBtn.addEventListener('click', () => {
    initGame(rows, cols, mineCount);
  });

  // F2 熱鍵重置
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F2') {
      const winMinesweeper = document.getElementById('win-minesweeper');
      if (winMinesweeper && !winMinesweeper.classList.contains('hidden')) {
        initGame(rows, cols, mineCount);
      }
    }
  });

  // 選單按鈕綁定
  document.getElementById('mine-new-game').addEventListener('click', () => {
    initGame(rows, cols, mineCount);
  });

  document.getElementById('mine-easy').addEventListener('click', () => {
    initGame(9, 9, 10);
  });

  document.getElementById('mine-medium').addEventListener('click', () => {
    initGame(16, 16, 40);
  });

  // 初始化第一局
  initGame(9, 9, 10);
});
