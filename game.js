(() => {
  'use strict';

  // ==================== 配置与主题梯队 ====================
  const TIERS = [
    {
      min: 0,
      name: '樱花粉老吴',
      badgeBg: 'linear-gradient(90deg, #ff6c92, #ff8f70)',
      main: '#ff6d99',
      light: '#ffc2d6',
      dark: '#d93d6c',
      rim: 'rgba(255, 196, 218, 0.85)',
      particles: ['#ff6d99', '#ff9db9', '#ff4d80', '#ffd1e0', '#ff85a8'],
      scoreColor: '#eb3e6b',
    },
    {
      min: 20,
      name: '蜜桃橙老吴',
      badgeBg: 'linear-gradient(90deg, #ff8547, #ffb347)',
      main: '#ff8a4c',
      light: '#ffd5b3',
      dark: '#d9571e',
      rim: 'rgba(255, 218, 185, 0.85)',
      particles: ['#ff8a4c', '#ffb677', '#ff6433', '#ffe0b8', '#ffa366'],
      scoreColor: '#e85d22',
    },
    {
      min: 50,
      name: '薄荷青老吴',
      badgeBg: 'linear-gradient(90deg, #27c7a5, #47b8ff)',
      main: '#33c9a8',
      light: '#baf5e6',
      dark: '#148f77',
      rim: 'rgba(186, 245, 230, 0.85)',
      particles: ['#33c9a8', '#7be3cb', '#1ba88a', '#c9faf0', '#4fd4ff'],
      scoreColor: '#179b80',
    },
    {
      min: 100,
      name: '星空紫老吴',
      badgeBg: 'linear-gradient(90deg, #8b5cf6, #ec4899)',
      main: '#9b6bff',
      light: '#decbff',
      dark: '#6335c9',
      rim: 'rgba(222, 203, 255, 0.88)',
      particles: ['#9b6bff', '#c4a6ff', '#ec4899', '#e9d8ff', '#7c4dff'],
      scoreColor: '#7844e8',
    },
    {
      min: 200,
      name: '传说金老吴',
      badgeBg: 'linear-gradient(90deg, #f59e0b, #facc15)',
      main: '#f5b31a',
      light: '#fff1b5',
      dark: '#c27803',
      rim: 'rgba(255, 243, 184, 0.92)',
      particles: ['#f5b31a', '#fde047', '#fb923c', '#fff7cc', '#eab308'],
      scoreColor: '#cf7d00',
    },
  ];

  const BALLOON_RX = 31;
  const BALLOON_RY = 36;
  const BALLOON_SPACING = 68;
  const HIT_HALF_WIDTH = 31;
  const NEEDLE_LENGTH = 96;
  const MAX_SWING_DEG = 26;
  const STORAGE_BEST_KEY = 'zha_laowu_best_v1';
  const STORAGE_PHOTO_KEY = 'zha_laowu_photo_v1';
  const STORAGE_SOUND_KEY = 'zha_laowu_sound_v1';
  const STORAGE_BOARD_KEY = 'zha_laowu_board_v1';
  const STORAGE_STATS_KEY = 'zha_laowu_stats_v1';
  const STORAGE_NAME_KEY = 'zha_laowu_player_v1';

  // 支持单文件导出时预埋的老吴头像（base64）
  const EMBEDDED_PHOTO_DATA_URL = window.__EMBEDDED_LAOWU_PHOTO__ || '';

  // ==================== DOM 引用 ====================
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const stageWrap = document.getElementById('stageWrap');
  const scoreNumEl = document.getElementById('scoreNum');
  const tierBadgeEl = document.getElementById('tierBadge');
  const bestScoreEl = document.getElementById('bestScore');
  const aimHudEl = document.getElementById('aimHud');
  const aimAngleEl = document.getElementById('aimAngle');
  const uploadBtn = document.getElementById('uploadBtn');
  const uploadBtnLabel = document.getElementById('uploadBtnLabel');
  const resetPhotoBtn = document.getElementById('resetPhotoBtn');
  const photoInput = document.getElementById('photoInput');
  const soundBtn = document.getElementById('soundBtn');
  const soundIcon = document.getElementById('soundIcon');
  const dropOverlay = document.getElementById('dropOverlay');
  const resultModal = document.getElementById('resultModal');
  const resultBadgeEl = document.getElementById('resultBadge');
  const resultScoreEl = document.getElementById('resultScore');
  const resultAngleEl = document.getElementById('resultAngle');
  const resultBestEl = document.getElementById('resultBest');
  const resultCommentEl = document.getElementById('resultComment');
  const retryBtn = document.getElementById('retryBtn');
  const posterBtn = document.getElementById('posterBtn');
  const exportHtmlBtn = document.getElementById('exportHtmlBtn');
  const rankBtn = document.getElementById('rankBtn');
  const resultRankBtn = document.getElementById('resultRankBtn');
  const rankModal = document.getElementById('rankModal');
  const rankCloseBtn = document.getElementById('rankCloseBtn');
  const rankOkBtn = document.getElementById('rankOkBtn');
  const rankClearBtn = document.getElementById('rankClearBtn');
  const rankListEl = document.getElementById('rankList');
  const playerNameInput = document.getElementById('playerNameInput');
  const sumGamesEl = document.getElementById('sumGames');
  const sumTotalEl = document.getElementById('sumTotal');
  const sumBestAngleEl = document.getElementById('sumBestAngle');
  const toastEl = document.getElementById('toast');

  // ==================== 状态 ====================
  let width = 420;
  let height = 780;
  let dpr = 1;

  let phase = 'aim'; // 'aim' | 'flying' | 'ending' | 'result'
  let score = 0;
  let bestScore = parseInt(localStorage.getItem(STORAGE_BEST_KEY) || '0', 10) || 0;
  let soundEnabled = localStorage.getItem(STORAGE_SOUND_KEY) !== '0';
  let playerName = localStorage.getItem(STORAGE_NAME_KEY) || '我';
  let latestRecordId = null;

  function loadLeaderboard() {
    try {
      const raw = localStorage.getItem(STORAGE_BOARD_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveLeaderboard(list) {
    try {
      localStorage.setItem(STORAGE_BOARD_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_STATS_KEY);
      const obj = raw ? JSON.parse(raw) : null;
      if (obj && typeof obj === 'object') {
        return {
          games: Number(obj.games) || 0,
          totalPops: Number(obj.totalPops) || 0,
          bestAngle: typeof obj.bestAngle === 'number' ? obj.bestAngle : null,
        };
      }
    } catch (_) {}
    return { games: 0, totalPops: 0, bestAngle: null };
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(stats));
    } catch (_) {}
  }

  function formatTime(ts) {
    const d = new Date(ts);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}/${day} ${hh}:${mm}`;
  }

  function recordRoundToLeaderboard(roundScore, absAngle) {
    const stats = loadStats();
    stats.games += 1;
    stats.totalPops += roundScore;
    if (roundScore > 0 && (stats.bestAngle === null || absAngle < stats.bestAngle)) {
      stats.bestAngle = Number(absAngle.toFixed(1));
    }
    saveStats(stats);

    const list = loadLeaderboard();
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    latestRecordId = id;
    const tier = getTier(roundScore);
    list.push({
      id,
      name: (playerName || '我').trim() || '我',
      score: roundScore,
      angle: Number(absAngle.toFixed(1)),
      tierName: tier.name,
      tierBg: tier.badgeBg,
      time: Date.now(),
    });
    list.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.angle !== b.angle) return a.angle - b.angle;
      return b.time - a.time;
    });
    const trimmed = list.slice(0, 20);
    saveLeaderboard(trimmed);
    const rankIdx = trimmed.findIndex((item) => item.id === id);
    return rankIdx >= 0 ? rankIdx + 1 : null;
  }

  function renderLeaderboard() {
    const stats = loadStats();
    const list = loadLeaderboard();

    playerNameInput.value = playerName;
    sumGamesEl.textContent = String(stats.games);
    sumTotalEl.textContent = String(stats.totalPops);
    sumBestAngleEl.textContent = stats.bestAngle !== null ? `${stats.bestAngle.toFixed(1)}°` : '--';

    rankListEl.innerHTML = '';
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'rank-empty';
      empty.textContent = '还没有战绩记录，快去扎一针老吴吧！🎯';
      rankListEl.appendChild(empty);
      return;
    }

    const medals = ['🥇', '🥈', '🥉'];
    list.forEach((item, idx) => {
      const row = document.createElement('div');
      const topClass = idx === 0 ? 'top1' : idx === 1 ? 'top2' : idx === 2 ? 'top3' : '';
      const latestClass = item.id === latestRecordId ? 'latest' : '';
      row.className = `rank-row ${topClass} ${latestClass}`.trim();

      const pos = document.createElement('div');
      pos.className = 'rank-pos';
      pos.textContent = idx < 3 ? medals[idx] : String(idx + 1);

      const info = document.createElement('div');
      info.className = 'rank-info';

      const infoTop = document.createElement('div');
      infoTop.className = 'rank-info-top';

      const nameEl = document.createElement('span');
      nameEl.className = 'rank-name';
      nameEl.textContent = item.name || '我';

      const tagEl = document.createElement('span');
      tagEl.className = 'rank-tier-tag';
      tagEl.textContent = item.tierName || getTier(item.score).name;
      tagEl.style.background = item.tierBg || getTier(item.score).badgeBg;

      infoTop.appendChild(nameEl);
      infoTop.appendChild(tagEl);

      const meta = document.createElement('div');
      meta.className = 'rank-meta';
      meta.textContent = `角度 ${Number(item.angle).toFixed(1)}° · ${formatTime(item.time)}`;

      info.appendChild(infoTop);
      info.appendChild(meta);

      const scoreEl = document.createElement('div');
      scoreEl.className = 'rank-score';
      scoreEl.innerHTML = `${item.score}<small>球</small>`;

      row.appendChild(pos);
      row.appendChild(info);
      row.appendChild(scoreEl);
      rankListEl.appendChild(row);
    });
  }

  function openLeaderboard() {
    renderLeaderboard();
    rankModal.hidden = false;
  }

  function closeLeaderboard() {
    rankModal.hidden = true;
  }

  // 瞄准晃动状态
  let swingTime = 0;
  let swingSpeed = 2.55; // rad/s
  let currentAngleDeg = 0;
  let launchAngleDeg = 0;
  let prevSign = 1;

  // 针与相机（世界坐标：y 向上为负，0 号气球在 y = 0）
  let needle = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angleRad: 0,
    speed: 820,
    handAlpha: 1,
    handDropY: 0,
  };
  let cameraY = 0; // 世界 y=0 映射到屏幕 firstBalloonScreenY - cameraY
  let shakeTime = 0;
  let shakeIntensity = 0;
  let endTimer = 0;

  // 气球队列（按索引懒生成）
  let balloons = [];
  let nextBalloonIndex = 0;
  let lowestUnpoppedIndex = 0;

  // 粒子、波纹、飘字、背景飘球
  let particles = [];
  let ripples = [];
  let floatTexts = [];
  let bgBalloons = [];

  // 自定义老吴照片
  let customPhotoImg = null;
  let customPhotoDataUrl = '';
  const spriteCache = new Map();

  // ==================== 音效引擎（Web Audio API） ====================
  let audioCtx = null;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTick() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function playLaunch() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playPop(combo) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. 清脆气球爆裂噪声脉冲
    const bufferSize = Math.floor(ac.sampleRate * 0.055);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 + Math.min(combo, 60) * 18, now);
    filter.Q.value = 1.4;

    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ac.destination);
    noise.start(now);

    // 2. 连击递增的悦耳音阶"啵"声
    const semitone = combo % 16;
    const baseFreq = 440 * Math.pow(2, semitone / 12);
    const osc = ac.createOscillator();
    const oGain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.085);
    oGain.gain.setValueAtTime(0.14, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(oGain);
    oGain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  function playEnd(hitCount) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const notes = hitCount >= 20 ? [523.25, 659.25, 783.99, 1046.5] : hitCount > 0 ? [440, 554.37, 659.25] : [320, 230];
    notes.forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  // ==================== 工具函数 ====================
  function getTier(s) {
    let current = TIERS[0];
    for (const t of TIERS) {
      if (s >= t.min) current = t;
    }
    return current;
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  function updateHUD() {
    const tier = getTier(score);
    scoreNumEl.textContent = String(score);
    scoreNumEl.style.color = tier.scoreColor;
    tierBadgeEl.textContent = tier.name;
    tierBadgeEl.style.background = tier.badgeBg;
    bestScoreEl.textContent = `最高 ${bestScore} 球`;
  }

  function bumpScoreAnim() {
    scoreNumEl.classList.remove('bump');
    void scoreNumEl.offsetWidth;
    scoreNumEl.classList.add('bump');
    setTimeout(() => scoreNumEl.classList.remove('bump'), 110);
  }

  // ==================== 老吴气球离屏精灵渲染 ====================
  function getBalloonSprite(tierIndex, scared) {
    const key = `${tierIndex}_${scared ? 1 : 0}_${customPhotoImg ? 'photo' : 'cartoon'}`;
    if (spriteCache.has(key)) return spriteCache.get(key);

    const tier = TIERS[tierIndex] || TIERS[0];
    const cw = 128;
    const ch = 152;
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const g = off.getContext('2d');

    const cx = cw / 2;
    const cy = 66;
    const rx = 50;
    const ry = 58;

    // 1. 底部气球打结口
    g.save();
    g.fillStyle = tier.dark;
    g.beginPath();
    g.moveTo(cx - 7, cy + ry - 2);
    g.lineTo(cx + 7, cy + ry - 2);
    g.lineTo(cx + 10, cy + ry + 9);
    g.quadraticCurveTo(cx, cy + ry + 13, cx - 10, cy + ry + 9);
    g.closePath();
    g.fill();
    g.restore();

    // 2. 气球本体填充 + 裁剪区域
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.closePath();

    const bodyGrad = g.createRadialGradient(cx - 16, cy - 22, 6, cx, cy, ry * 1.15);
    bodyGrad.addColorStop(0, tier.light);
    bodyGrad.addColorStop(0.58, tier.main);
    bodyGrad.addColorStop(1, tier.dark);
    g.fillStyle = bodyGrad;
    g.fill();

    g.clip();

    if (customPhotoImg) {
      // 将上传的老吴照片等比覆盖绘制在气球内
      const img = customPhotoImg;
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      g.drawImage(img, sx, sy, side, side, cx - rx, cy - ry, rx * 2, ry * 2);

      // 柔和的边缘着色，让照片与气球融为一体
      const tintGrad = g.createRadialGradient(cx, cy, rx * 0.48, cx, cy, ry * 1.05);
      tintGrad.addColorStop(0, 'rgba(255,255,255,0)');
      tintGrad.addColorStop(0.75, 'rgba(255,255,255,0.06)');
      tintGrad.addColorStop(1, tier.dark + 'b5');
      g.fillStyle = tintGrad;
      g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    } else {
      // 内置搞笑卡通"老吴"表情
      drawCartoonLaoWu(g, cx, cy, rx, ry, scared, tier);
    }

    // 3. 3D 气球高光与反光
    const shineGrad = g.createRadialGradient(cx - 20, cy - 26, 2, cx - 18, cy - 24, 28);
    shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    shineGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.18)');
    shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = shineGrad;
    g.beginPath();
    g.ellipse(cx - 18, cy - 25, 16, 24, -0.45, 0, Math.PI * 2);
    g.fill();

    // 右下角微弱环境反光
    g.strokeStyle = 'rgba(255,255,255,0.34)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, rx - 4, 0.25, 1.15);
    g.stroke();

    g.restore();

    // 4. 外描边
    g.strokeStyle = tier.rim;
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.stroke();

    spriteCache.set(key, off);
    return off;
  }

  function drawCartoonLaoWu(g, cx, cy, rx, ry, scared, tier) {
    // 皮肤底色圆脸
    g.fillStyle = '#ffe0c2';
    g.beginPath();
    g.ellipse(cx, cy + 4, 34, 38, 0, 0, Math.PI * 2);
    g.fill();

    // 经典中分/呆毛头发
    g.fillStyle = '#2b2430';
    g.beginPath();
    g.arc(cx, cy - 10, 35, Math.PI * 1.04, Math.PI * 1.96);
    g.quadraticCurveTo(cx + 10, cy - 14, cx, cy - 26);
    g.quadraticCurveTo(cx - 12, cy - 12, cx - 34, cy - 8);
    g.closePath();
    g.fill();

    // 头顶两根翘起的呆毛
    g.strokeStyle = '#2b2430';
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - 2, cy - 42);
    g.quadraticCurveTo(cx - 10, cy - 54, cx - 2, cy - 52);
    g.moveTo(cx + 3, cy - 42);
    g.quadraticCurveTo(cx + 14, cy - 53, cx + 10, cy - 45);
    g.stroke();

    // 浓眉
    g.strokeStyle = '#2b2430';
    g.lineWidth = 3.5;
    if (scared) {
      // 惊恐八字眉
      g.beginPath();
      g.moveTo(cx - 22, cy - 6);
      g.lineTo(cx - 9, cy - 12);
      g.moveTo(cx + 22, cy - 6);
      g.lineTo(cx + 9, cy - 12);
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(cx - 22, cy - 10);
      g.quadraticCurveTo(cx - 15, cy - 14, cx - 8, cy - 10);
      g.moveTo(cx + 8, cy - 10);
      g.quadraticCurveTo(cx + 15, cy - 14, cx + 22, cy - 10);
      g.stroke();
    }

    // 黑框眼镜
    g.strokeStyle = '#2b2430';
    g.lineWidth = 2.6;
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath();
    g.arc(cx - 14, cy + 1, 10, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(cx + 14, cy + 1, 10, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 4, cy + 1);
    g.lineTo(cx + 4, cy + 1);
    g.stroke();

    // 眼珠
    g.fillStyle = '#1e1624';
    if (scared) {
      // 针来了！往下看且瞳孔震动
      g.beginPath();
      g.arc(cx - 14, cy + 4, 3.2, 0, Math.PI * 2);
      g.arc(cx + 14, cy + 4, 3.2, 0, Math.PI * 2);
      g.fill();
      // 额头冷汗
      g.fillStyle = '#55c6ff';
      g.beginPath();
      g.moveTo(cx + 26, cy - 22);
      g.quadraticCurveTo(cx + 31, cy - 12, cx + 26, cy - 10);
      g.quadraticCurveTo(cx + 21, cy - 12, cx + 26, cy - 22);
      g.fill();
    } else {
      g.beginPath();
      g.arc(cx - 13, cy + 1, 3.6, 0, Math.PI * 2);
      g.arc(cx + 13, cy + 1, 3.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(cx - 14.5, cy - 0.5, 1.3, 0, Math.PI * 2);
      g.arc(cx + 11.5, cy - 0.5, 1.3, 0, Math.PI * 2);
      g.fill();
    }

    // 腮红
    g.fillStyle = 'rgba(255, 110, 140, 0.38)';
    g.beginPath();
    g.ellipse(cx - 22, cy + 13, 6, 3.5, 0, 0, Math.PI * 2);
    g.ellipse(cx + 22, cy + 13, 6, 3.5, 0, 0, Math.PI * 2);
    g.fill();

    // 嘴巴
    if (scared) {
      g.fillStyle = '#c83252';
      g.beginPath();
      g.ellipse(cx, cy + 20, 7, 9, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.strokeStyle = '#7c323c';
      g.lineWidth = 2.8;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(cx, cy + 13, 10, 0.2, Math.PI - 0.2);
      g.stroke();
    }

    // 底部清晰"老吴"名牌
    g.fillStyle = tier.dark;
    g.beginPath();
    g.roundRect(cx - 21, cy + 32, 42, 17, 8);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = 'bold 12px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('老吴', cx, cy + 41);
  }

  // ==================== 照片加载与保存 ====================
  function loadPhotoFromDataUrl(dataUrl, persist) {
    return new Promise((resolve) => {
      if (!dataUrl) {
        customPhotoImg = null;
        customPhotoDataUrl = '';
        spriteCache.clear();
        updatePhotoButtons();
        resolve(false);
        return;
      }
      const img = new Image();
      img.onload = () => {
        customPhotoImg = img;
        customPhotoDataUrl = dataUrl;
        spriteCache.clear();
        if (persist) {
          try {
            localStorage.setItem(STORAGE_PHOTO_KEY, dataUrl);
          } catch (_) {
            // 忽略存储配额限制
          }
        }
        updatePhotoButtons();
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = dataUrl;
    });
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择图片文件哦～');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const tempImg = new Image();
      tempImg.onload = () => {
        // 压缩并居中裁切为 240x240 JPEG，体积轻巧，方便存本地与打包分享
        const size = 240;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const cctx = c.getContext('2d');
        const side = Math.min(tempImg.width, tempImg.height);
        const sx = (tempImg.width - side) / 2;
        const sy = (tempImg.height - side) / 2;
        cctx.drawImage(tempImg, sx, sy, side, side, 0, 0, size, size);
        const compressed = c.toDataURL('image/jpeg', 0.86);
        loadPhotoFromDataUrl(compressed, true).then((ok) => {
          if (ok) showToast('气球已全部换成老吴啦！🎯');
        });
      };
      tempImg.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function updatePhotoButtons() {
    if (customPhotoImg) {
      uploadBtnLabel.textContent = '换照片';
      resetPhotoBtn.hidden = false;
    } else {
      uploadBtnLabel.textContent = '换老吴照片';
      resetPhotoBtn.hidden = true;
    }
  }

  // ==================== 布局与初始化 ====================
  function getLayout() {
    const centerX = width * 0.5;
    const firstBalloonScreenY = height * 0.52;
    const targetDotY = firstBalloonScreenY + BALLOON_RY + 22;
    const pivotY = targetDotY + 148;
    const arcRadius = pivotY - targetDotY;
    return { centerX, firstBalloonScreenY, targetDotY, pivotY, arcRadius };
  }

  function resize() {
    const rect = stageWrap.getBoundingClientRect();
    width = Math.max(300, rect.width);
    height = Math.max(500, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bgBalloons.length === 0) initBgBalloons();
  }

  function initBgBalloons() {
    bgBalloons = [];
    const colors = [
      'rgba(255, 166, 198, 0.28)',
      'rgba(173, 206, 255, 0.26)',
      'rgba(255, 224, 158, 0.26)',
      'rgba(176, 236, 218, 0.26)',
      'rgba(208, 186, 255, 0.26)',
    ];
    for (let i = 0; i < 14; i++) {
      bgBalloons.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 14 + Math.random() * 20,
        speed: 10 + Math.random() * 18,
        driftPhase: Math.random() * Math.PI * 2,
        color: colors[i % colors.length],
      });
    }
  }

  function ensureBalloonsUpTo(targetIndex) {
    while (nextBalloonIndex <= targetIndex) {
      balloons.push({
        index: nextBalloonIndex,
        x: 0, // 相对 centerX 的偏移
        y: -nextBalloonIndex * BALLOON_SPACING,
        popped: false,
        wobblePhase: nextBalloonIndex * 0.65,
      });
      nextBalloonIndex++;
    }
  }

  function resetRound() {
    phase = 'aim';
    score = 0;
    cameraY = 0;
    shakeTime = 0;
    shakeIntensity = 0;
    endTimer = 0;
    swingTime = Math.random() * Math.PI * 2;
    prevSign = 1;

    balloons = [];
    nextBalloonIndex = 0;
    lowestUnpoppedIndex = 0;
    ensureBalloonsUpTo(18);

    particles = [];
    ripples = [];
    floatTexts = [];

    needle.handAlpha = 1;
    needle.handDropY = 0;
    needle.speed = 840;

    resultModal.hidden = true;
    aimHudEl.classList.remove('hidden');
    updateHUD();
  }

  // ==================== 放针动作 ====================
  function launchNeedle() {
    if (phase !== 'aim') return;
    ensureAudio();
    playLaunch();

    const layout = getLayout();
    launchAngleDeg = currentAngleDeg;
    const rad = (launchAngleDeg * Math.PI) / 180;

    // 计算针尖当前在世界坐标中的精确位置
    const tipScreenX = layout.centerX + Math.sin(rad) * layout.arcRadius;
    const tipScreenY = layout.pivotY - Math.cos(rad) * layout.arcRadius;

    needle.x = tipScreenX - layout.centerX;
    needle.y = tipScreenY - layout.firstBalloonScreenY;
    needle.angleRad = rad;
    needle.speed = 860;
    needle.vx = Math.sin(rad) * needle.speed;
    needle.vy = -Math.cos(rad) * needle.speed;

    phase = 'flying';
    aimHudEl.classList.add('hidden');
  }

  // ==================== 特效生成 ====================
  function spawnPopEffects(worldX, worldY, tier) {
    // 1. 散落花瓣/气球碎片
    const count = 22;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 90 + Math.random() * 240;
      particles.push({
        x: worldX + (Math.random() - 0.5) * 14,
        y: worldY + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        rx: 4 + Math.random() * 5,
        ry: 2.5 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        color: tier.particles[i % tier.particles.length],
        life: 0.48 + Math.random() * 0.3,
        maxLife: 0.78,
      });
    }

    // 2. 双层扩散波纹圈
    ripples.push({
      x: worldX,
      y: worldY,
      r: 18,
      maxR: 72,
      color: tier.main,
      life: 0.36,
      maxLife: 0.36,
    });
    ripples.push({
      x: worldX,
      y: worldY,
      r: 10,
      maxR: 52,
      color: tier.light,
      life: 0.28,
      maxLife: 0.28,
    });

    // 3. 飘浮 +1（复刻截图多枚 +1 效果）
    const offsets = [-36, 34];
    const side = offsets[score % offsets.length] + (Math.random() - 0.5) * 12;
    floatTexts.push({
      text: '+1',
      x: worldX + side,
      y: worldY - 8,
      vy: -78,
      color: tier.scoreColor,
      size: 20,
      life: 0.62,
      maxLife: 0.62,
    });

    // 里程碑吐槽弹幕
    const milestones = {
      10: '10连扎 · 老吴刚热身！',
      20: '20连扎 · 蜜桃橙老吴！',
      35: '35连扎 · 老吴开始慌了！',
      50: '50连扎 · 老吴彻底破防！',
      80: '80连扎 · 这手速太离谱！',
      100: '100连扎 · 针神降世！',
      150: '150连扎 · 老吴气球厂倒闭！',
      200: '200连扎 · 传说金老吴！',
    };
    if (milestones[score]) {
      floatTexts.push({
        text: milestones[score],
        x: 0,
        y: worldY - 46,
        vy: -54,
        color: '#ffffff',
        bg: tier.dark,
        size: 15,
        life: 1.25,
        maxLife: 1.25,
      });
    }
  }

  // ==================== 结算弹窗 ====================
  function showResult() {
    phase = 'result';
    playEnd(score);

    const tier = getTier(score);
    const absAngle = Math.abs(launchAngleDeg);
    const rankPos = recordRoundToLeaderboard(score, absAngle);

    resultBadgeEl.textContent = rankPos && rankPos <= 3 ? `${tier.name} · 个人第 ${rankPos} 名!` : tier.name;
    resultBadgeEl.style.background = tier.badgeBg;
    resultScoreEl.textContent = String(score);
    resultScoreEl.style.color = tier.scoreColor;
    resultAngleEl.textContent = `${absAngle.toFixed(1)}°`;
    resultBestEl.textContent = `${bestScore} 球`;

    let comment = '';
    if (score === 0) {
      comment = '一针扎了个寂寞！老吴在旁边笑出了声 😂';
    } else if (score < 10) {
      comment = `只给老吴挠了个痒（偏了 ${absAngle.toFixed(1)}°），再瞄准点！`;
    } else if (score < 30) {
      comment = '手挺稳啊！老吴已经开始捂脑袋了 👀';
    } else if (score < 60) {
      comment = '精准连扎！老吴气球排着队破防 💥';
    } else if (score < 120) {
      comment = '太强了！老吴连夜申请换防弹气球 🔥';
    } else {
      comment = '人体激光瞄准器！老吴彻底被你扎服了 👑';
    }
    resultCommentEl.textContent = comment;
    resultModal.hidden = false;
  }

  // ==================== 物理更新 ====================
  function update(dt) {
    // 背景飘球缓慢上浮
    for (const b of bgBalloons) {
      b.y -= b.speed * dt;
      b.driftPhase += dt * 1.1;
      if (b.y < -b.r * 2) {
        b.y = height + b.r * 2;
        b.x = Math.random() * width;
      }
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }

    if (phase === 'aim') {
      swingTime += dt * swingSpeed;
      currentAngleDeg = Math.sin(swingTime) * MAX_SWING_DEG;
      const sign = currentAngleDeg >= 0 ? 1 : -1;
      if (sign !== prevSign) {
        prevSign = sign;
        playTick();
      }
      const absDeg = Math.abs(currentAngleDeg);
      aimAngleEl.textContent = `${absDeg.toFixed(1)}°`;
      aimAngleEl.classList.toggle('perfect', absDeg < 1.3);
    } else if (phase === 'flying') {
      // 手掌松开后渐隐下移
      needle.handAlpha = Math.max(0, needle.handAlpha - dt * 3.8);
      needle.handDropY += dt * 180;

      // 随着连击增加，速度略有提升，更爽快
      const targetSpeed = Math.min(1180, 860 + score * 2.2);
      needle.speed += (targetSpeed - needle.speed) * Math.min(1, dt * 6);

      // 超高连击时加入极微弱的高空气流，让 0.0° 极限冲分也有终点和悬念
      if (score >= 90) {
        const breeze = (launchAngleDeg >= 0 ? 1 : -1) * 0.0022 * dt;
        needle.angleRad += breeze;
      }

      needle.vx = Math.sin(needle.angleRad) * needle.speed;
      needle.vy = -Math.cos(needle.angleRad) * needle.speed;

      // 子步推进防止高速穿透漏判
      const steps = 3;
      const subDt = dt / steps;
      let missed = false;

      for (let s = 0; s < steps; s++) {
        needle.x += needle.vx * subDt;
        needle.y += needle.vy * subDt;

        // 相机平滑跟随针
        if (needle.y < cameraY) {
          cameraY = needle.y;
        }

        // 动态补充上方气球
        const topNeeded = Math.ceil((-cameraY + height) / BALLOON_SPACING) + 8;
        ensureBalloonsUpTo(topNeeded);

        // 检查当前最低未破气球
        while (lowestUnpoppedIndex < balloons.length) {
          const bl = balloons[lowestUnpoppedIndex];
          if (bl.popped) {
            lowestUnpoppedIndex++;
            continue;
          }

          // 针尖进入该气球高度区间
          if (needle.y <= bl.y + BALLOON_RY * 0.85) {
            const dx = Math.abs(needle.x - bl.x);
            if (dx <= HIT_HALF_WIDTH) {
              // 扎爆老吴！
              bl.popped = true;
              lowestUnpoppedIndex++;
              score++;
              if (score > bestScore) {
                bestScore = score;
                try {
                  localStorage.setItem(STORAGE_BEST_KEY, String(bestScore));
                } catch (_) {}
              }
              const tier = getTier(score);
              playPop(score);
              spawnPopEffects(bl.x, bl.y, tier);
              shakeTime = 0.07;
              shakeIntensity = 2.4;
              updateHUD();
              bumpScoreAnim();
              continue;
            } else if (needle.y < bl.y - BALLOON_RY * 0.55) {
              // 针尖已经越过该气球中线但横向脱靶
              missed = true;
              break;
            }
          }
          break;
        }

        if (missed || Math.abs(needle.x) > width * 0.55) {
          missed = true;
          break;
        }
      }

      if (missed) {
        phase = 'ending';
        endTimer = 0.52;
      }
    } else if (phase === 'ending') {
      needle.x += needle.vx * dt;
      needle.y += needle.vy * dt;
      endTimer -= dt;
      if (endTimer <= 0) {
        showResult();
      }
    }

    // 更新粒子
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 420 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    // 更新波纹
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life -= dt;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      const prog = 1 - rp.life / rp.maxLife;
      rp.r = 14 + (rp.maxR - 14) * (1 - Math.pow(1 - prog, 2));
    }

    // 更新飘字
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  // ==================== 绘制 ====================
  function draw() {
    const layout = getLayout();
    const tier = getTier(score);
    const tierIndex = TIERS.indexOf(tier);

    ctx.clearRect(0, 0, width, height);

    // 1. 梦幻柔和背景飘球（也带着淡淡的老吴轮廓）
    drawBackgroundBalloons();

    // 应用微震动
    ctx.save();
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // 世界坐标到屏幕坐标转换
    const toScreenX = (wx) => layout.centerX + wx;
    const toScreenY = (wy) => layout.firstBalloonScreenY + (wy - cameraY);

    // 2. 瞄准辅助虚线与中心黄点（仅在瞄准阶段或刚放针时显示）
    if (phase === 'aim' || needle.handAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = phase === 'aim' ? 1 : needle.handAlpha;
      drawAimGuides(layout);
      ctx.restore();
    }

    // 3. 波纹扩散圈
    for (const rp of ripples) {
      const alpha = Math.max(0, rp.life / rp.maxLife) * 0.55;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(toScreenX(rp.x), toScreenY(rp.y), rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. 垂直气球列（全员老吴！）
    const spriteNormal = getBalloonSprite(tierIndex, false);
    const spriteScared = getBalloonSprite(tierIndex, true);
    const drawW = BALLOON_RX * 2.52;
    const drawH = BALLOON_RY * 2.58;
    const nowSec = performance.now() * 0.003;

    for (let i = Math.max(0, lowestUnpoppedIndex - 1); i < balloons.length; i++) {
      const bl = balloons[i];
      if (bl.popped) continue;
      const sy = toScreenY(bl.y);
      if (sy < -BALLOON_RY * 2.5) break;
      if (sy > height + BALLOON_RY * 2.5) continue;

      const isNext = i === lowestUnpoppedIndex;
      const swayX = phase === 'aim' ? Math.sin(nowSec + bl.wobblePhase) * 1.1 : 0;
      const sx = toScreenX(bl.x) + swayX;
      const spr = isNext && (phase === 'flying' || Math.abs(currentAngleDeg) < 4) ? spriteScared : spriteNormal;

      ctx.drawImage(spr, sx - drawW / 2, sy - drawH * 0.44, drawW, drawH);
    }

    // 5. 银针与拿针的手
    if (phase === 'aim') {
      const rad = (currentAngleDeg * Math.PI) / 180;
      const tipX = layout.centerX + Math.sin(rad) * layout.arcRadius;
      const tipY = layout.pivotY - Math.cos(rad) * layout.arcRadius;
      drawNeedleAndHand(tipX, tipY, rad, 1, 0);
    } else {
      const tipX = toScreenX(needle.x);
      const tipY = toScreenY(needle.y);
      // 飞行的针
      drawSilverNeedle(tipX, tipY, needle.angleRad);
      // 渐隐放开的手
      if (needle.handAlpha > 0.01) {
        const rad = (launchAngleDeg * Math.PI) / 180;
        const origTipX = layout.centerX + Math.sin(rad) * layout.arcRadius;
        const origTipY = layout.pivotY - Math.cos(rad) * layout.arcRadius;
        drawHandOnly(origTipX, origTipY, rad, needle.handAlpha, needle.handDropY);
      }
    }

    // 6. 爆裂花瓣碎片
    for (const p of particles) {
      const alpha = Math.min(1, p.life / (p.maxLife * 0.6));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(toScreenX(p.x), toScreenY(p.y));
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. 飘浮 +1 与里程碑弹幕
    for (const ft of floatTexts) {
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
      ctx.save();
      ctx.globalAlpha = alpha;
      const sx = toScreenX(ft.x);
      const sy = toScreenY(ft.y);
      ctx.font = `900 ${ft.size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (ft.bg) {
        const tw = ctx.measureText(ft.text).width + 24;
        ctx.fillStyle = ft.bg;
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, sy - 15, tw, 30, 15);
        ctx.fill();
      }
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawBackgroundBalloons() {
    for (const b of bgBalloons) {
      const x = b.x + Math.sin(b.driftPhase) * 10;
      const y = b.y;
      ctx.save();
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(x, y, b.r * 0.88, b.r, 0, 0, Math.PI * 2);
      ctx.fill();

      // 细气球线
      ctx.strokeStyle = 'rgba(180, 150, 190, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + b.r);
      ctx.quadraticCurveTo(x + 5, y + b.r + 18, x - 2, y + b.r + 36);
      ctx.stroke();

      // 微弱高光点
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(x - b.r * 0.3, y - b.r * 0.32, b.r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAimGuides(layout) {
    const maxRad = ((MAX_SWING_DEG + 4) * Math.PI) / 180;

    // 1. 中心竖直虚线
    ctx.save();
    ctx.strokeStyle = 'rgba(165, 118, 156, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(layout.centerX, layout.targetDotY);
    ctx.lineTo(layout.centerX, layout.pivotY + 20);
    ctx.stroke();

    // 2. 弧形摇摆虚线轨迹
    ctx.strokeStyle = 'rgba(165, 118, 156, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.arc(
      layout.centerX,
      layout.pivotY,
      layout.arcRadius,
      -Math.PI / 2 - maxRad,
      -Math.PI / 2 + maxRad
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. 中心瞄准黄点
    const isNearZero = Math.abs(currentAngleDeg) < 1.8;
    ctx.fillStyle = isNearZero ? 'rgba(255, 224, 92, 0.45)' : 'rgba(255, 224, 92, 0.22)';
    ctx.beginPath();
    ctx.arc(layout.centerX, layout.targetDotY, isNearZero ? 14 : 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe159';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(layout.centerX, layout.targetDotY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSilverNeedle(tipX, tipY, angleRad) {
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(angleRad);

    // 金属渐变针身（针尖在 (0,0)，针尾在 (0, NEEDLE_LENGTH)）
    const grad = ctx.createLinearGradient(-3, 0, 3, 0);
    grad.addColorStop(0, '#788496');
    grad.addColorStop(0.42, '#ffffff');
    grad.addColorStop(0.7, '#b5c0cf');
    grad.addColorStop(1, '#586270');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0); // 锋利针尖
    ctx.lineTo(2.4, 24);
    ctx.lineTo(2.9, NEEDLE_LENGTH - 8);
    ctx.quadraticCurveTo(0, NEEDLE_LENGTH + 2, -2.9, NEEDLE_LENGTH - 8);
    ctx.lineTo(-2.4, 24);
    ctx.closePath();
    ctx.fill();

    // 针眼
    ctx.fillStyle = '#535c6b';
    ctx.beginPath();
    ctx.ellipse(0, NEEDLE_LENGTH - 15, 1.0, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 飞行拖尾微光
    if (phase === 'flying') {
      const trail = ctx.createLinearGradient(0, NEEDLE_LENGTH, 0, NEEDLE_LENGTH + 38);
      trail.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      trail.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = trail;
      ctx.fillRect(-1.5, NEEDLE_LENGTH, 3, 38);
    }

    ctx.restore();
  }

  function drawHandOnly(tipX, tipY, angleRad, alpha, dropY) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(tipX, tipY + dropY);
    ctx.rotate(angleRad);

    // 手掌位置在针中后段（y ≈ 58 ~ 142）
    const hx = 14;
    const hy = 98;

    // 手腕与手掌主体
    const skinGrad = ctx.createLinearGradient(hx - 24, hy - 20, hx + 32, hy + 40);
    skinGrad.addColorStop(0, '#ffe3cf');
    skinGrad.addColorStop(0.65, '#f6c3a4');
    skinGrad.addColorStop(1, '#e0a07d');

    ctx.fillStyle = skinGrad;
    ctx.strokeStyle = '#a86b51';
    ctx.lineWidth = 1.6;

    // 手腕与掌心
    ctx.beginPath();
    ctx.roundRect(hx - 22, hy - 10, 48, 56, 22);
    ctx.fill();
    ctx.stroke();

    // 蜷缩的中指/无名指/小指（在右侧）
    const fingers = [
      { x: hx + 16, y: hy - 18, w: 14, h: 28 },
      { x: hx + 27, y: hy - 12, w: 13, h: 26 },
      { x: hx + 36, y: hy - 2, w: 11, h: 22 },
    ];
    for (const f of fingers) {
      ctx.fillStyle = skinGrad;
      ctx.beginPath();
      ctx.roundRect(f.x - f.w / 2, f.y, f.w, f.h, 7);
      ctx.fill();
      ctx.stroke();
      // 指甲
      ctx.fillStyle = '#fff1ea';
      ctx.beginPath();
      ctx.roundRect(f.x - f.w / 2 + 2.5, f.y + 3, f.w - 5, 6, 3);
      ctx.fill();
    }

    // 食指捏针（斜向左上方靠近针身）
    ctx.save();
    ctx.translate(hx - 8, hy - 18);
    ctx.rotate(-0.28);
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.roundRect(-7, -20, 14, 34, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff1ea';
    ctx.beginPath();
    ctx.roundRect(-4.5, -17, 9, 7, 3);
    ctx.fill();
    ctx.restore();

    // 大拇指按在针身上（最前景）
    ctx.save();
    ctx.translate(hx - 14, hy + 2);
    ctx.rotate(0.42);
    ctx.fillStyle = '#ffdfc8';
    ctx.beginPath();
    ctx.roundRect(-8, -18, 16, 30, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff4ee';
    ctx.beginPath();
    ctx.roundRect(-5, -15, 10, 7, 3);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawNeedleAndHand(tipX, tipY, angleRad, alpha, dropY) {
    drawSilverNeedle(tipX, tipY, angleRad);
    drawHandOnly(tipX, tipY, angleRad, alpha, dropY);
  }

  // ==================== 战绩海报导出 ====================
  function downloadPoster() {
    const tier = getTier(score);
    const tierIndex = TIERS.indexOf(tier);
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1040;
    const g = c.getContext('2d');

    // 背景渐变
    const bg = g.createLinearGradient(0, 0, 0, c.height);
    bg.addColorStop(0, '#e8e9ff');
    bg.addColorStop(0.5, '#f8ebff');
    bg.addColorStop(1, '#ffe5f2');
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);

    // 装饰气球
    const spr = getBalloonSprite(tierIndex, false);
    g.drawImage(spr, 360 - 110, 120, 220, 260);

    // 标题
    g.fillStyle = '#33223b';
    g.font = '900 42px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.textAlign = 'center';
    g.fillText('解压挑战 · 无限扎老吴', 360, 92);

    // 白色战绩卡片
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath();
    g.roundRect(70, 420, 580, 490, 40);
    g.fill();

    // 称号
    g.fillStyle = tier.main;
    g.beginPath();
    g.roundRect(240, 466, 240, 50, 25);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '800 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(tier.name, 360, 500);

    // 分数
    g.fillStyle = tier.scoreColor;
    g.font = '900 132px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(String(score), 360, 646);

    g.fillStyle = '#5e4b66';
    g.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(`本局扎破 ${score} 个老吴 · 历史最高 ${bestScore} 球`, 360, 710);

    g.fillStyle = '#8b7692';
    g.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(`放针角度：${Math.abs(launchAngleDeg).toFixed(1)}°`, 360, 764);

    g.fillStyle = '#473650';
    g.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText(resultCommentEl.textContent, 360, 836);

    const a = document.createElement('a');
    a.download = `扎老吴战绩-${score}球.png`;
    a.href = c.toDataURL('image/png');
    a.click();
    showToast('战绩海报已保存！📸');
  }

  // ==================== 一键打包单文件可分享 HTML ====================
  async function exportStandaloneHtml() {
    try {
      let cssText = '';
      let jsText = '';

      // 如果本身已经是内联单文件版，直接抓取 <style> 和 <script>
      const inlineStyle = document.querySelector('style[data-bundled="true"]');
      const inlineScript = document.querySelector('script[data-bundled="true"]');

      if (inlineStyle && inlineScript) {
        cssText = inlineStyle.textContent;
        jsText = inlineScript.textContent;
      } else {
        // 多文件模式下尝试读取 style.css 与 game.js
        const [cssRes, jsRes] = await Promise.all([fetch('style.css'), fetch('game.js')]);
        cssText = await cssRes.text();
        jsText = await jsRes.text();
      }

      const photoJson = JSON.stringify(customPhotoDataUrl || '');
      const LT = '<';
      const scriptTagRe = new RegExp(LT + 'scr' + 'ipt[\\s\\S]*?' + LT + '/scr' + 'ipt>', 'gi');
      const bodyHtml = document.body.innerHTML
        .replace(scriptTagRe, '')
        .trim();

      const fullHtml = [
        `${LT}!DOCTYPE html>`,
        `${LT}html lang="zh-CN">`,
        `${LT}head>`,
        `  ${LT}meta charset="UTF-8" />`,
        `  ${LT}meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />`,
        `  ${LT}title>解压挑战 · 无限扎老吴${LT}/title>`,
        `  ${LT}style data-bundled="true">`,
        cssText,
        `  ${LT}/style>`,
        `${LT}/head>`,
        `${LT}body>`,
        bodyHtml,
        `  ${LT}script>window.__EMBEDDED_LAOWU_PHOTO__ = ${photoJson};${LT}/script>`,
        `  ${LT}script data-bundled="true">`,
        jsText,
        `  ${LT}/script>`,
        `${LT}/body>`,
        `${LT}/html>`,
      ].join('\n');

      const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '无限扎老吴-分享版.html';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('单文件网页已下载，发给朋友双击就能玩！🎉');
    } catch (err) {
      showToast('请通过单文件版打开，或直接分享「无限扎老吴-下载即玩.html」');
    }
  }

  // ==================== 事件绑定 ====================
  function onStagePointerDown(e) {
    if (e.target !== canvas) return;
    if (phase === 'aim') {
      launchNeedle();
    }
  }

  stageWrap.addEventListener('pointerdown', onStagePointerDown);

  window.addEventListener('keydown', (e) => {
    if (document.activeElement === playerNameInput || !rankModal.hidden) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (phase === 'aim') {
        launchNeedle();
      } else if (phase === 'result') {
        resetRound();
      }
    }
  });

  retryBtn.addEventListener('click', () => resetRound());
  posterBtn.addEventListener('click', () => downloadPoster());
  exportHtmlBtn.addEventListener('click', () => exportStandaloneHtml());
  rankBtn.addEventListener('click', () => openLeaderboard());
  resultRankBtn.addEventListener('click', () => openLeaderboard());
  rankCloseBtn.addEventListener('click', () => closeLeaderboard());
  rankOkBtn.addEventListener('click', () => closeLeaderboard());
  rankModal.addEventListener('click', (e) => {
    if (e.target === rankModal) closeLeaderboard();
  });

  playerNameInput.addEventListener('input', (e) => {
    playerName = (e.target.value || '').trim() || '我';
    try {
      localStorage.setItem(STORAGE_NAME_KEY, playerName);
    } catch (_) {}
  });

  let clearConfirmTimer = null;
  let clearArmed = false;
  rankClearBtn.addEventListener('click', () => {
    if (!clearArmed) {
      clearArmed = true;
      rankClearBtn.textContent = '再点确认清空';
      clearTimeout(clearConfirmTimer);
      clearConfirmTimer = setTimeout(() => {
        clearArmed = false;
        rankClearBtn.textContent = '清空记录';
      }, 3000);
      return;
    }
    clearArmed = false;
    rankClearBtn.textContent = '清空记录';
    try {
      localStorage.removeItem(STORAGE_BOARD_KEY);
      localStorage.removeItem(STORAGE_STATS_KEY);
      localStorage.removeItem(STORAGE_BEST_KEY);
    } catch (_) {}
    bestScore = 0;
    latestRecordId = null;
    updateHUD();
    renderLeaderboard();
    showToast('个人排行榜已清空');
  });

  uploadBtn.addEventListener('click', () => photoInput.click());
  photoInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleImageFile(file);
    photoInput.value = '';
  });

  resetPhotoBtn.addEventListener('click', () => {
    try {
      localStorage.removeItem(STORAGE_PHOTO_KEY);
    } catch (_) {}
    loadPhotoFromDataUrl('', false);
    showToast('已恢复默认卡通老吴');
  });

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
    try {
      localStorage.setItem(STORAGE_SOUND_KEY, soundEnabled ? '1' : '0');
    } catch (_) {}
    if (soundEnabled) {
      ensureAudio();
      playTick();
    }
  });

  // 拖拽图片到页面直接换老吴照片
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay.hidden = false;
  });
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.hidden = true;
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.hidden = true;
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  });

  window.addEventListener('resize', resize);

  // ==================== 主循环 ====================
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // ==================== 启动 ====================
  soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
  resize();
  resetRound();

  const savedPhoto = localStorage.getItem(STORAGE_PHOTO_KEY) || EMBEDDED_PHOTO_DATA_URL;
  if (savedPhoto) {
    loadPhotoFromDataUrl(savedPhoto, false);
  } else {
    updatePhotoButtons();
  }

  requestAnimationFrame(loop);
})();
