// Windows 98 Widgets & Accessory Logic (Notepad Formats, Monitor, Timer Enlargement)

document.addEventListener('DOMContentLoaded', () => {

  // ================= 1. 記事本 Notepad (支援格式化與狀態記憶) =================
  const notepadTextarea = document.getElementById('notepad-textarea');
  const notepadStatus = document.getElementById('notepad-status');
  const notepadSave = document.getElementById('notepad-save');
  const notepadClear = document.getElementById('notepad-clear');
  const notepadDownload = document.getElementById('notepad-download');

  // 格式化控制元素
  const notepadFontFamily = document.getElementById('notepad-font-family');
  const notepadFontSize = document.getElementById('notepad-font-size');
  const notepadBtnBold = document.getElementById('notepad-btn-bold');
  const notepadBtnItalic = document.getElementById('notepad-btn-italic');
  const notepadBtnLeft = document.getElementById('notepad-btn-left');
  const notepadBtnCenter = document.getElementById('notepad-btn-center');
  const notepadBtnRight = document.getElementById('notepad-btn-right');
  const notepadColor = document.getElementById('notepad-color');

  // 格式化狀態
  let noteFormats = {
    fontFamily: 'font-sans',
    fontSize: '14px',
    isBold: false,
    isItalic: false,
    align: 'left',
    color: '#000000'
  };

  // ================= 復原 (Undo) 與 重做 (Redo) 核心邏輯 =================
  const notepadUndoStack = [notepadTextarea.value || ''];
  const notepadRedoStack = [];
  const maxNotepadHistory = 50;

  function pushNotepadUndo(val) {
    const textVal = val !== undefined ? val : notepadTextarea.value;
    if (textVal === notepadUndoStack[notepadUndoStack.length - 1]) return;
    
    notepadUndoStack.push(textVal);
    if (notepadUndoStack.length > maxNotepadHistory) {
      notepadUndoStack.shift();
    }
    notepadRedoStack.length = 0; // 新操作清空 Redo
  }

  function notepadUndo() {
    if (notepadUndoStack.length <= 1) {
      // 已經是初始狀態，如果 Redo 棧為空且當前 textarea 有值，可將其存入 Redo 供重做
      if (notepadTextarea.value !== '') {
        notepadRedoStack.push(notepadTextarea.value);
        notepadTextarea.value = '';
        localStorage.setItem('win98_notepad_content', '');
        updateLineColInfo();
        notepadStatus.textContent = '已復原為空';
      }
      return;
    }
    
    const current = notepadTextarea.value;
    notepadRedoStack.push(current);

    const prev = notepadUndoStack.pop();
    // 如果 pop 出來的跟當前一樣，再 pop 一次
    let finalPrev = prev;
    if (finalPrev === current && notepadUndoStack.length > 0) {
      finalPrev = notepadUndoStack.pop();
    }
    notepadTextarea.value = finalPrev;
    
    localStorage.setItem('win98_notepad_content', finalPrev);
    updateLineColInfo();
    notepadStatus.textContent = '已復原';
  }

  function notepadRedo() {
    if (notepadRedoStack.length === 0) return;

    const current = notepadTextarea.value;
    notepadUndoStack.push(current);

    const next = notepadRedoStack.pop();
    notepadTextarea.value = next;

    localStorage.setItem('win98_notepad_content', next);
    updateLineColInfo();
    notepadStatus.textContent = '已重做';
  }

  // 暴露 API 供全域調用
  window.pushNotepadUndo = pushNotepadUndo;
  window.notepadUndo = notepadUndo;
  window.notepadRedo = notepadRedo;

  // 從快取載入文字與格式
  const cachedNote = localStorage.getItem('win98_notepad_content');
  if (cachedNote !== null) {
    notepadTextarea.value = cachedNote;
    notepadUndoStack[0] = cachedNote; // 同步更新初始歷史
  }

  const cachedFormats = localStorage.getItem('win98_notepad_formats');
  if (cachedFormats !== null) {
    try {
      noteFormats = JSON.parse(cachedFormats);
    } catch(e) {
      console.warn("載入記事本格式快取失敗：", e);
    }
  }

  // 套用格式到 textarea 與更新工具列 UI
  function applyFormats() {
    // A. 字型
    notepadTextarea.className = `w-full h-full p-2 outline-none resize-none win-inset select-text ${noteFormats.fontFamily}`;
    notepadFontFamily.value = noteFormats.fontFamily;

    // B. 大小
    notepadTextarea.style.fontSize = noteFormats.fontSize;
    notepadFontSize.value = noteFormats.fontSize;

    // C. 粗體
    if (noteFormats.isBold) {
      notepadTextarea.style.fontWeight = 'bold';
      notepadBtnBold.classList.add('win-inset', 'active-pressed');
      notepadBtnBold.classList.remove('win-outset-button');
    } else {
      notepadTextarea.style.fontWeight = 'normal';
      notepadBtnBold.classList.remove('win-inset', 'active-pressed');
      notepadBtnBold.classList.add('win-outset-button');
    }

    // D. 斜體
    if (noteFormats.isItalic) {
      notepadTextarea.style.fontStyle = 'italic';
      notepadBtnItalic.classList.add('win-inset', 'active-pressed');
      notepadBtnItalic.classList.remove('win-outset-button');
    } else {
      notepadTextarea.style.fontStyle = 'normal';
      notepadBtnItalic.classList.remove('win-inset', 'active-pressed');
      notepadBtnItalic.classList.add('win-outset-button');
    }

    // E. 對齊
    notepadTextarea.style.textAlign = noteFormats.align;
    // 重置所有對齊按鈕
    [notepadBtnLeft, notepadBtnCenter, notepadBtnRight].forEach(btn => {
      btn.classList.remove('win-inset', 'active-pressed');
      btn.classList.add('win-outset-button');
    });
    if (noteFormats.align === 'left') {
      notepadBtnLeft.classList.add('win-inset', 'active-pressed');
      notepadBtnLeft.classList.remove('win-outset-button');
    } else if (noteFormats.align === 'center') {
      notepadBtnCenter.classList.add('win-inset', 'active-pressed');
      notepadBtnCenter.classList.remove('win-outset-button');
    } else if (noteFormats.align === 'right') {
      notepadBtnRight.classList.add('win-inset', 'active-pressed');
      notepadBtnRight.classList.remove('win-outset-button');
    }

    // F. 顏色
    notepadTextarea.style.color = noteFormats.color;
    notepadColor.value = noteFormats.color;

    // 儲存格式快取
    localStorage.setItem('win98_notepad_formats', JSON.stringify(noteFormats));
  }

  // 初始化套用格式
  applyFormats();

  // 事件綁定
  notepadFontFamily.addEventListener('change', () => {
    noteFormats.fontFamily = notepadFontFamily.value;
    applyFormats();
  });

  notepadFontSize.addEventListener('change', () => {
    noteFormats.fontSize = notepadFontSize.value;
    applyFormats();
  });

  notepadBtnBold.addEventListener('click', () => {
    noteFormats.isBold = !noteFormats.isBold;
    applyFormats();
  });

  notepadBtnItalic.addEventListener('click', () => {
    noteFormats.isItalic = !noteFormats.isItalic;
    applyFormats();
  });

  notepadBtnLeft.addEventListener('click', () => {
    noteFormats.align = 'left';
    applyFormats();
  });

  notepadBtnCenter.addEventListener('click', () => {
    noteFormats.align = 'center';
    applyFormats();
  });

  notepadBtnRight.addEventListener('click', () => {
    noteFormats.align = 'right';
    applyFormats();
  });

  notepadColor.addEventListener('input', () => {
    noteFormats.color = notepadColor.value;
    applyFormats();
  });

  // 自動存檔與行列定位
  let notepadInputTimeout = null;
  notepadTextarea.addEventListener('input', () => {
    localStorage.setItem('win98_notepad_content', notepadTextarea.value);
    notepadStatus.textContent = '已自動存檔';
    updateLineColInfo();

    // 300毫秒防抖寫入撤銷歷史
    if (notepadInputTimeout) clearTimeout(notepadInputTimeout);
    notepadInputTimeout = setTimeout(() => {
      pushNotepadUndo();
    }, 300);
  });

  notepadTextarea.addEventListener('keyup', updateLineColInfo);
  notepadTextarea.addEventListener('click', updateLineColInfo);

  function updateLineColInfo() {
    const text = notepadTextarea.value;
    const selStart = notepadTextarea.selectionStart;
    const lines = text.substring(0, selStart).split('\n');
    const lineNum = lines.length;
    const colNum = lines[lines.length - 1].length + 1;
    
    const infoSpan = document.querySelector('#win-notepad .win-status-inset span:last-child');
    if (infoSpan) {
      infoSpan.textContent = `第 ${lineNum} 行，第 ${colNum} 字`;
    }
  }

  // 檔案選單邏輯
  const notepadMenuNew = document.getElementById('notepad-menu-new');
  if (notepadMenuNew) {
    notepadMenuNew.addEventListener('click', () => {
      if (confirm('確定要開新檔案嗎？目前未儲存的變更將會遺失。')) {
        pushNotepadUndo();
        notepadTextarea.value = '';
        localStorage.setItem('win98_notepad_content', '');
        
        // 重置撤銷歷史
        notepadUndoStack.length = 0;
        notepadUndoStack.push('');
        notepadRedoStack.length = 0;

        const winNotepad = document.getElementById('win-notepad');
        if (winNotepad) {
          const titleText = winNotepad.querySelector('.title-text');
          if (titleText) {
            titleText.innerText = '無標題 - 記事本';
          }
        }
        notepadStatus.textContent = '新文字檔案已建立';
        updateLineColInfo();
      }
    });
  }

  notepadSave.addEventListener('click', () => {
    localStorage.setItem('win98_notepad_content', notepadTextarea.value);
    notepadStatus.textContent = '儲存成功！';
    setTimeout(() => { notepadStatus.textContent = '已自動存檔'; }, 2000);
  });

  notepadClear.addEventListener('click', () => {
    if (confirm('確定要清除記事本內容嗎？')) {
      pushNotepadUndo();
      notepadTextarea.value = '';
      localStorage.setItem('win98_notepad_content', '');
      notepadStatus.textContent = '內容已清空';
      updateLineColInfo();
    }
  });

  notepadDownload.addEventListener('click', () => {
    const blob = new Blob([notepadTextarea.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'note.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notepadStatus.textContent = '已匯出 note.txt';
  });

  // 編輯選單按鈕與快捷鍵 (Ctrl+Z/Ctrl+Y) 綁定
  const npMenuUndo = document.getElementById('notepad-menu-undo');
  const npMenuRedo = document.getElementById('notepad-menu-redo');

  if (npMenuUndo) npMenuUndo.addEventListener('click', notepadUndo);
  if (npMenuRedo) npMenuRedo.addEventListener('click', notepadRedo);

  if (notepadTextarea) {
    notepadTextarea.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        notepadUndo();
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        notepadRedo();
      }
    });
  }


  // ================= 2. 效能監視器 (Chart.js) =================
  let monitorChart = null;
  const cpuValEl = document.getElementById('monitor-cpu-val');
  const memValEl = document.getElementById('monitor-mem-val');
  let monitorIntervalId = null;
  let desktopActivity = 0;

  // 滑鼠移動偵測以提高 CPU 負荷模擬
  document.getElementById('desktop').addEventListener('mousemove', () => {
    desktopActivity = Math.min(60, desktopActivity + 3.5);
  });

  window.initMonitorChart = function() {
    if (monitorChart) return;

    const ctx = document.getElementById('monitor-chart').getContext('2d');
    const labels = Array(20).fill('');
    const cpuData = Array(20).fill(12);
    const memData = Array(20).fill(70);

    monitorChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'CPU',
            data: cpuData,
            borderColor: '#00ff00',
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
            tension: 0.2
          },
          {
            label: '記憶體',
            data: memData,
            borderColor: '#00ffff',
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
            tension: 0.1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            labels: {
              color: '#000',
              font: { family: 'Tahoma', size: 10 }
            }
          }
        },
        scales: {
          x: { display: false },
          y: {
            min: 0,
            max: 100,
            ticks: {
              color: '#404040',
              font: { family: 'Tahoma', size: 9 },
              stepSize: 20
            },
            grid: {
              color: '#808080',
              lineWidth: 0.5
            }
          }
        }
      }
    });

    if (monitorIntervalId) clearInterval(monitorIntervalId);
    monitorIntervalId = setInterval(() => {
      let cpuPercent = Math.floor(Math.random() * 12) + 4 + Math.floor(desktopActivity);
      cpuPercent = Math.min(99, cpuPercent);
      desktopActivity = Math.max(0, desktopActivity - 2.5);

      let memMB = Math.floor(Math.random() * 6) + 70; // 70-76 MB
      let memPercent = Math.floor((memMB / 128) * 100);

      cpuValEl.textContent = `${cpuPercent} %`;
      memValEl.textContent = `${memMB} MB / 128 MB`;

      if (monitorChart) {
        monitorChart.data.datasets[0].data.shift();
        monitorChart.data.datasets[0].data.push(cpuPercent);

        monitorChart.data.datasets[1].data.shift();
        monitorChart.data.datasets[1].data.push(memPercent);

        monitorChart.update('none');
      }
    }, 1000);
  };


  // ================= 3. 時鐘與計時器 (數字放大與切換功能) =================
  const tabBtnClock = document.getElementById('tab-btn-clock');
  const tabBtnStopwatch = document.getElementById('tab-btn-stopwatch');
  const tabBtnCountdown = document.getElementById('tab-btn-countdown');
  const timerSizeToggle = document.getElementById('timer-size-toggle');

  const tabClock = document.getElementById('tab-clock');
  const tabStopwatch = document.getElementById('tab-stopwatch');
  const tabCountdown = document.getElementById('tab-countdown');

  const timerWin = document.getElementById('win-timer');
  const timerBigTime = document.getElementById('timer-big-time');
  const stopwatchDisplay = document.getElementById('stopwatch-display');
  const countdownDisplay = document.getElementById('countdown-display');

  // 大小狀態，預設為大
  let isTimerLarge = true;

  function switchTab(activeBtn, activeTab) {
    [tabBtnClock, tabBtnStopwatch, tabBtnCountdown].forEach(btn => {
      btn.classList.add('win-outset-button');
      btn.classList.remove('win-inset');
      btn.style.paddingTop = '';
      btn.style.paddingLeft = '';
    });
    activeBtn.classList.remove('win-outset-button');
    activeBtn.classList.add('win-inset');
    activeBtn.style.paddingTop = '2px';
    activeBtn.style.paddingLeft = '2px';

    [tabClock, tabStopwatch, tabCountdown].forEach(tab => {
      tab.classList.add('hidden');
    });
    activeTab.classList.remove('hidden');
  }

  tabBtnClock.addEventListener('click', () => switchTab(tabBtnClock, tabClock));
  tabBtnStopwatch.addEventListener('click', () => switchTab(tabBtnStopwatch, tabStopwatch));
  tabBtnCountdown.addEventListener('click', () => switchTab(tabBtnCountdown, tabCountdown));

  // 🔍 放大數字切換功能
  timerSizeToggle.addEventListener('click', () => {
    isTimerLarge = !isTimerLarge;
    updateTimerSizeUI();
  });

  function updateTimerSizeUI() {
    const displays = [timerBigTime, stopwatchDisplay, countdownDisplay];
    
    if (isTimerLarge) {
      // 放大數字
      displays.forEach(d => {
        d.classList.remove('text-3xl', 'text-5xl');
        d.classList.add('text-7xl');
        d.style.paddingTop = '12px';
        d.style.paddingBottom = '12px';
      });
      // 動態加大視窗尺寸
      timerWin.style.width = '480px';
      timerWin.style.height = '360px';
      timerSizeToggle.querySelector('span').textContent = '🔍 縮小數字';
    } else {
      // 縮小數字
      displays.forEach(d => {
        d.classList.remove('text-7xl', 'text-5xl');
        d.classList.add('text-3xl');
        d.style.paddingTop = '4px';
        d.style.paddingBottom = '4px';
      });
      // 還原視窗尺寸
      timerWin.style.width = '400px';
      timerWin.style.height = '320px';
      timerSizeToggle.querySelector('span').textContent = '🔍 放大數字';
    }
  }

  // 初始化大小設定 (預設放大)
  updateTimerSizeUI();

  // A. 系統時鐘
  const bigDate = document.getElementById('timer-big-date');
  function updateBigClock() {
    const now = new Date();
    const hrs = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const secs = String(now.getSeconds()).padStart(2, '0');
    timerBigTime.textContent = `${hrs}:${mins}:${secs}`;

    const yy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const dayName = days[now.getDay()];
    bigDate.textContent = `${yy}年${mm}月${dd}日 ${dayName}`;
  }
  updateBigClock();
  setInterval(updateBigClock, 1000);

  // B. 碼錶
  let stopwatchInterval = null;
  let stopwatchTime = 0; 
  const stopwatchStart = document.getElementById('stopwatch-start');
  const stopwatchStop = document.getElementById('stopwatch-stop');
  const stopwatchReset = document.getElementById('stopwatch-reset');

  function formatStopwatch(t) {
    const ms = t % 100;
    const totalSecs = Math.floor(t / 100);
    const secs = totalSecs % 60;
    const mins = Math.floor(totalSecs / 60);

    const mmStr = String(mins).padStart(2, '0');
    const ssStr = String(secs).padStart(2, '0');
    const msStr = String(ms).padStart(2, '0');
    return `${mmStr}:${ssStr}.${msStr}`;
  }

  stopwatchStart.addEventListener('click', () => {
    stopwatchStart.disabled = true;
    stopwatchStop.disabled = false;
    stopwatchInterval = setInterval(() => {
      stopwatchTime++;
      stopwatchDisplay.textContent = formatStopwatch(stopwatchTime);
    }, 10);
  });

  stopwatchStop.addEventListener('click', () => {
    stopwatchStart.disabled = false;
    stopwatchStop.disabled = true;
    clearInterval(stopwatchInterval);
  });

  stopwatchReset.addEventListener('click', () => {
    stopwatchStart.disabled = false;
    stopwatchStop.disabled = true;
    clearInterval(stopwatchInterval);
    stopwatchTime = 0;
    stopwatchDisplay.textContent = '00:00.00';
  });

  // C. 倒數計時
  let countdownInterval = null;
  let countdownSeconds = 60;
  const countdownInput = document.getElementById('countdown-input');
  const countdownStart = document.getElementById('countdown-start');
  const countdownStop = document.getElementById('countdown-stop');
  const countdownReset = document.getElementById('countdown-reset');

  function formatCountdown(s) {
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  countdownInput.addEventListener('change', () => {
    countdownSeconds = parseInt(countdownInput.value) || 60;
    countdownDisplay.textContent = formatCountdown(countdownSeconds);
  });

  function playBeepSound() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const playBeep = (time, freq) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square'; 
        osc.frequency.setValueAtTime(freq, time);
        
        gain.gain.setValueAtTime(0.12, time);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.22);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(time);
        osc.stop(time + 0.25);
      };

      const now = audioCtx.currentTime;
      playBeep(now, 880);     
      playBeep(now + 0.35, 880); 
    } catch (e) {
      console.warn("音效播放失敗: ", e);
    }
  }

  countdownStart.addEventListener('click', () => {
    countdownStart.disabled = true;
    countdownStop.disabled = false;
    countdownInput.disabled = true;

    countdownInterval = setInterval(() => {
      countdownSeconds--;
      countdownDisplay.textContent = formatCountdown(countdownSeconds);

      if (countdownSeconds <= 0) {
        clearInterval(countdownInterval);
        playBeepSound();
        alert('⏰ 時間到！倒數計時完畢！');
        countdownResetFunc();
      }
    }, 1000);
  });

  countdownStop.addEventListener('click', () => {
    countdownStart.disabled = false;
    countdownStop.disabled = true;
    clearInterval(countdownInterval);
  });

  function countdownResetFunc() {
    countdownStart.disabled = false;
    countdownStop.disabled = true;
    countdownInput.disabled = false;
    clearInterval(countdownInterval);
    countdownSeconds = parseInt(countdownInput.value) || 60;
    countdownDisplay.textContent = formatCountdown(countdownSeconds);
  }

  countdownReset.addEventListener('click', countdownResetFunc);

  // 初始顯示倒數
  countdownDisplay.textContent = formatCountdown(countdownSeconds);

  // ================= 5. Internet Explorer 8-bit MIDI 音樂播放器與真實網址跳轉 =================
  const bgmPlayBtn = document.getElementById('ie-bgm-play');
  const bgmStopBtn = document.getElementById('ie-bgm-stop');
  
  let bgmAudioCtx = null;
  let bgmTimer = null;
  let currentNoteIndex = 0;
  
  // 兩隻老虎 8-bit MIDI 經典複音旋律
  // 簡譜：1 2 3 1, 1 2 3 1, 3 4 5, 3 4 5, 5 6 5 4 3 1, 5 6 5 4 3 1, 2 5(低) 1, 2 5(低) 1
  const melody = [
    261.63, 293.66, 329.63, 261.63,  261.63, 293.66, 329.63, 261.63,
    329.63, 349.23, 392.00,          329.63, 349.23, 392.00,
    392.00, 440.00, 392.00, 349.23, 329.63, 261.63,  392.00, 440.00, 392.00, 349.23, 329.63, 261.63,
    293.66, 196.00, 261.63,          293.66, 196.00, 261.63
  ];
  
  // 對應音符拍數 (0.75 / 0.25 組合為「兩隻...」的附點八分音符切分節奏)
  const beats = [
    1, 1, 1, 1,      1, 1, 1, 1,
    1, 1, 2,         1, 1, 2,
    0.75, 0.25, 0.75, 0.25, 1, 1,   0.75, 0.25, 0.75, 0.25, 1, 1,
    1, 1, 2,         1, 1, 2
  ];
  
  const beatDuration = 320; // 拍速為 320ms (較為活潑輕快)
  
  function playNextMidiNote() {
    if (!bgmAudioCtx) return;
    
    const freq = melody[currentNoteIndex];
    const beat = beats[currentNoteIndex];
    const duration = beat * beatDuration;
    
    const osc = bgmAudioCtx.createOscillator();
    const gain = bgmAudioCtx.createGain();
    
    osc.type = 'square'; // 方波
    osc.frequency.setValueAtTime(freq, bgmAudioCtx.currentTime);
    
    gain.gain.setValueAtTime(0.06, bgmAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, bgmAudioCtx.currentTime + (duration / 1000) * 0.85);
    
    osc.connect(gain);
    gain.connect(bgmAudioCtx.destination);
    osc.start();
    
    setTimeout(() => {
      try {
        osc.stop();
        osc.disconnect();
      } catch(e) {}
    }, duration);
    
    currentNoteIndex = (currentNoteIndex + 1) % melody.length;
    bgmTimer = setTimeout(playNextMidiNote, duration);
  }
  
  bgmPlayBtn.addEventListener('click', () => {
    bgmPlayBtn.disabled = true;
    bgmStopBtn.disabled = false;
    
    if (!bgmAudioCtx) {
      bgmAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (bgmAudioCtx.state === 'suspended') {
      bgmAudioCtx.resume();
    }
    
    currentNoteIndex = 0;
    playNextMidiNote();
  });
  
  bgmStopBtn.addEventListener('click', () => {
    bgmPlayBtn.disabled = false;
    bgmStopBtn.disabled = true;
    
    if (bgmTimer) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
    }
  });

  // --- Internet Explorer 網址跳轉控制邏輯 ---
  const ieAddressBar = document.getElementById('ie-address-bar');
  const ieGoBtn = document.getElementById('ie-go-btn');
  const ieCustomPage = document.getElementById('ie-custom-page');
  const ieIframe = document.getElementById('ie-iframe');
  const ieIframeBanner = document.getElementById('ie-iframe-banner');
  const ieBannerLink = document.getElementById('ie-banner-link');

  function navigateIe() {
    let url = ieAddressBar.value.trim();
    if (!url) return;

    // 前往其他網域時停止 8-bit 背景音樂，避免混音干擾
    if (bgmTimer) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
      bgmPlayBtn.disabled = false;
      bgmStopBtn.disabled = true;
    }

    // 判斷是否為預設首頁
    if (url === 'https://www.facebook.com/happyliyuchilltiger' || url === 'https://www.facebook.com/happyliyuchilltiger/') {
      ieCustomPage.classList.remove('hidden');
      ieIframe.classList.add('hidden');
      ieIframe.src = '';
      ieIframeBanner.classList.add('hidden');
      return;
    }

    // 自動補足 URL 協定
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
      ieAddressBar.value = url;
    }

    // 更新資訊提示條的新分頁開啟連結
    ieBannerLink.href = url;

    // 將 iframe 的 src 指向新網址並顯示
    ieIframe.src = url;
    ieCustomPage.classList.add('hidden');
    ieIframe.classList.remove('hidden');

    // 顯示經典 Windows 資訊提示欄
    ieIframeBanner.classList.remove('hidden');
  }

  if (ieGoBtn && ieAddressBar) {
    ieGoBtn.addEventListener('click', navigateIe);
    ieAddressBar.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        navigateIe();
      }
    });
  }

  // 當 IE 視窗關閉時自動停止音樂並重設回首頁
  document.querySelector('#win-ie .btn-close').addEventListener('click', () => {
    bgmPlayBtn.disabled = false;
    bgmStopBtn.disabled = true;
    if (bgmTimer) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
    }
    
    // 重設 IE 回首頁狀態
    if (ieAddressBar && ieCustomPage && ieIframe && ieIframeBanner) {
      ieAddressBar.value = 'https://www.facebook.com/happyliyuchilltiger';
      ieCustomPage.classList.remove('hidden');
      ieIframe.classList.add('hidden');
      ieIframe.src = '';
      ieIframeBanner.classList.add('hidden');
    }
  });
});
