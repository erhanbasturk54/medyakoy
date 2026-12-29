/**
 * AjanEkibi — Poki.com Kalitesinde Ortak Oyun Kabuğu (UI + Web Audio + Garaj/Kostüm + Juice)
 * Tüm 2D ve 3D Three.js HTML5 oyunları için:
 * - Canlı arka planlı Poki açılış ekranı (Başlık, Açıklama, Oynanış Tuşları, Garaj, ▶ OYNA)
 * - Üst HUD: Skor, Kombo, Altın, Seviye, Can/Kalkan, Ses Aç/Kapat, Duraklat, Tam Ekran
 * - Oyun içi Garaj/Kostüm Mağazası (toplanan altınlarla localStorage kalıcı açılım)
 * - Zengin prosedürel Web Audio SFX (pentatonik kombo çanı, patlama gürültüsü, lazer, zafer akoru)
 * - Yüzen kombo/puan metinleri + ekran sarsıntısı + yıldızlı Oyun Bitti ekranı
 */

function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPokiShell({
  title,
  desc,
  instructions,
  accent = "#38bdf8",
  accent2 = "#f59e0b",
  bg1 = "#090d1f",
  bg2 = "#1b2848",
  startLives = 3,
  speedMult = 1,
  useThree = false,
  skins = [],
  controlsHtml = "",
  hudExtraHtml = "",
  gameJs = ""
}) {
  const threeScripts = useThree
    ? `<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js" onerror="var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';document.head.appendChild(s);"></script>`
    : "";

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no" />
  <title>${escHtml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Outfit:wght@500;700;800;900&display=swap" rel="stylesheet" />
  ${threeScripts}
  <style>
    :root { --acc:${accent}; --acc2:${accent2}; --bg1:${bg1}; --bg2:${bg2}; }
    * { box-sizing:border-box; margin:0; padding:0; -webkit-tap-highlight-color:transparent; user-select:none; }
    html, body { width:100%; height:100%; overflow:hidden; background:var(--bg1); color:#fff; font-family:'Outfit','Segoe UI',system-ui,sans-serif; touch-action:none; }
    #stage, #fxCanvas { position:fixed; inset:0; width:100%; height:100%; display:block; }
    #fxCanvas { pointer-events:none; z-index:8; }

    /* POKI TOP HUD */
    .hud { position:fixed; top:10px; left:10px; right:10px; z-index:15; display:flex; justify-content:space-between; align-items:flex-start; gap:8px; pointer-events:none; }
    .hud-group { display:flex; flex-wrap:wrap; gap:6px; align-items:center; pointer-events:auto; }
    .pill {
      background:rgba(11,17,34,0.72); border:1.5px solid rgba(255,255,255,0.18);
      backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px);
      padding:6px 12px; border-radius:999px; font-size:13px; font-weight:800;
      display:inline-flex; align-items:center; gap:7px;
      box-shadow:0 6px 18px rgba(0,0,0,0.35);
    }
    .pill b { color:var(--acc); font-family:'Fredoka',sans-serif; font-size:15px; }
    .pill.coin b { color:#fbbf24; }
    .pill.combo { background:linear-gradient(135deg,#f97316,#ec4899); border-color:#fde047; color:#fff; transform:scale(0); transition:transform .16s cubic-bezier(.34,1.56,.64,1); }
    .pill.combo.show { transform:scale(1); }
    .pill.combo b { color:#fef08a; }
    .icon-btn {
      width:38px; height:38px; border-radius:12px; background:rgba(11,17,34,0.78);
      border:1.5px solid rgba(255,255,255,0.2); color:#fff; font-size:16px;
      display:grid; place-items:center; cursor:pointer; backdrop-filter:blur(8px);
      box-shadow:0 4px 12px rgba(0,0,0,0.32); transition:transform .12s, background .15s;
    }
    .icon-btn:active { transform:scale(0.92); background:var(--acc); color:#090d16; }

    /* POKI OVERLAYS */
    .overlay {
      position:fixed; inset:0; z-index:25; display:flex; align-items:center; justify-content:center;
      padding:16px; background:radial-gradient(circle at 50% 35%, rgba(15,23,42,0.42), rgba(5,9,20,0.78));
      backdrop-filter:blur(5px); -webkit-backdrop-filter:blur(5px);
      transition:opacity .22s ease;
    }
    .overlay.hide { opacity:0; pointer-events:none; }
    .card {
      width:100%; max-width:440px; max-height:92vh; overflow-y:auto;
      background:linear-gradient(180deg,rgba(20,30,56,0.94),rgba(10,16,32,0.96));
      border:2px solid rgba(255,255,255,0.18); border-radius:26px; padding:22px 20px; text-align:center;
      box-shadow:0 24px 70px rgba(0,0,0,0.68), inset 0 1px 0 rgba(255,255,255,0.22);
      animation:popIn .32s cubic-bezier(.34,1.56,.64,1);
    }
    @keyframes popIn { from { transform:scale(.88) translateY(16px); opacity:0; } to { transform:scale(1) translateY(0); opacity:1; } }
    .studio-badge {
      display:inline-flex; align-items:center; gap:6px; padding:4px 12px; border-radius:999px;
      background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.18);
      font-size:11px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:#fde68a; margin-bottom:10px;
    }
    .game-title {
      font-family:'Fredoka',sans-serif; font-size:clamp(26px,6.5vw,38px); line-height:1.08;
      font-weight:700; color:#fff; margin-bottom:10px;
      text-shadow:0 4px 0 rgba(0,0,0,0.45), 0 0 28px var(--acc);
    }
    .desc { font-size:13.5px; color:#cbd5e1; line-height:1.5; margin-bottom:14px; }
    .ctrl-box {
      background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12);
      border-radius:14px; padding:10px 13px; font-size:12.5px; color:#fef08a;
      line-height:1.45; margin-bottom:16px; text-align:left;
    }
    .btn-row { display:flex; gap:10px; margin-top:6px; }
    .play-btn {
      flex:1; border:none; border-radius:18px; padding:15px 20px;
      font-family:'Fredoka',sans-serif; font-size:20px; font-weight:700; letter-spacing:.02em;
      color:#08101c; cursor:pointer;
      background:linear-gradient(180deg,#4ade80 0%,#16a34a 100%);
      box-shadow:0 6px 0 #14532d, 0 12px 30px rgba(34,197,94,0.48), inset 0 2px 0 rgba(255,255,255,0.5);
      transition:transform .1s, box-shadow .1s;
    }
    .play-btn:hover { filter:brightness(1.06); }
    .play-btn:active { transform:translateY(4px); box-shadow:0 2px 0 #14532d, 0 4px 12px rgba(34,197,94,0.35); }
    .sec-btn {
      border:none; border-radius:18px; padding:14px 16px;
      font-family:'Fredoka',sans-serif; font-size:15px; font-weight:700; color:#fff; cursor:pointer;
      background:linear-gradient(180deg,#3b82f6 0%,#1d4ed8 100%);
      box-shadow:0 5px 0 #1e3a8a, inset 0 1.5px 0 rgba(255,255,255,0.35);
      transition:transform .1s;
    }
    .sec-btn:active { transform:translateY(3px); }
    .gold-btn {
      background:linear-gradient(180deg,#fbbf24 0%,#d97706 100%); color:#0f172a;
      box-shadow:0 5px 0 #78350f, inset 0 1.5px 0 rgba(255,255,255,0.45);
    }

    /* STARS & STATS */
    .stars-row { font-size:34px; letter-spacing:6px; margin:4px 0 10px; filter:drop-shadow(0 4px 10px rgba(251,191,36,0.45)); }
    .record-tag { display:inline-block; background:linear-gradient(135deg,#f59e0b,#ef4444); color:#fff; font-size:12px; font-weight:900; padding:4px 12px; border-radius:999px; margin-bottom:10px; }
    .stat-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:16px; }
    .stat-box { background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:14px; padding:10px 6px; }
    .stat-box span { display:block; font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase; }
    .stat-box b { display:block; font-family:'Fredoka',sans-serif; font-size:21px; color:var(--acc); margin-top:2px; }

    /* GARAGE / SKIN SHOP */
    .skin-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin:12px 0 16px; }
    .skin-card {
      background:rgba(255,255,255,0.06); border:2px solid rgba(255,255,255,0.12);
      border-radius:16px; padding:12px 10px; cursor:pointer; transition:transform .12s, border-color .15s;
      display:flex; flex-direction:column; align-items:center; gap:6px;
    }
    .skin-card:active { transform:scale(0.96); }
    .skin-card.active { border-color:#4ade80; background:rgba(74,222,128,0.14); box-shadow:0 0 18px rgba(74,222,128,0.28); }
    .skin-swatch { width:44px; height:44px; border-radius:14px; border:2px solid rgba(255,255,255,0.45); display:grid; place-items:center; font-size:22px; box-shadow:0 6px 14px rgba(0,0,0,0.35); }
    .skin-name { font-size:13px; font-weight:800; color:#fff; }
    .skin-price { font-size:11.5px; font-weight:800; color:#fbbf24; }
    .skin-card.owned .skin-price { color:#4ade80; }

    /* TOUCH CONTROLS */
    .touch-bar { position:fixed; bottom:14px; left:14px; right:14px; z-index:14; display:flex; justify-content:space-between; align-items:flex-end; pointer-events:none; }
    .tgroup { display:flex; gap:10px; pointer-events:auto; }
    .tbtn {
      width:64px; height:64px; border-radius:20px;
      background:rgba(12,18,36,0.62); border:2px solid rgba(255,255,255,0.28);
      color:#fff; font-size:22px; font-weight:900; display:grid; place-items:center;
      cursor:pointer; backdrop-filter:blur(8px); box-shadow:0 6px 16px rgba(0,0,0,0.35);
      transition:transform .08s, background .1s;
    }
    .tbtn:active { background:var(--acc); color:#090d16; transform:scale(0.92); border-color:#fff; }
    .tbtn-wide { width:auto; padding:0 18px; font-size:14px; font-family:'Fredoka',sans-serif; }

    /* POWERUP BAR */
    .pw-bar { position:fixed; top:60px; left:50%; transform:translateX(-50%); z-index:14; display:flex; gap:8px; pointer-events:none; }
    .pw-tag { background:rgba(15,23,42,0.86); border:1.5px solid #fbbf24; color:#fef08a; padding:4px 12px; border-radius:999px; font-size:12px; font-weight:800; box-shadow:0 4px 14px rgba(0,0,0,0.4); }

    @media (hover:hover) and (pointer:fine) {
      .touch-bar.auto-hide { opacity:0.35; transition:opacity .2s; }
      .touch-bar.auto-hide:hover { opacity:0.95; }
    }
  </style>
</head>
<body>
  <canvas id="stage"></canvas>
  <canvas id="fxCanvas"></canvas>

  <div class="hud">
    <div class="hud-group">
      <div class="pill"><span>SKOR</span> <b id="uiScore">0</b></div>
      <div class="pill coin"><span>🪙</span> <b id="uiCoins">0</b></div>
      <div class="pill combo" id="uiComboPill"><span>🔥</span> <b id="uiCombo">x2</b></div>
      ${hudExtraHtml}
    </div>
    <div class="hud-group">
      <div class="pill"><span id="uiLives">❤️❤️❤️</span></div>
      <button class="icon-btn" id="btnSound" title="Ses Aç/Kapat">🔊</button>
      <button class="icon-btn" id="btnPause" title="Duraklat">⏸</button>
      <button class="icon-btn" id="btnFs" title="Tam Ekran">⛶</button>
    </div>
  </div>
  <div class="pw-bar" id="pwBar"></div>

  <!-- START OVERLAY -->
  <div class="overlay" id="startOv">
    <div class="card">
      <div class="studio-badge">⚡ JUPKİ STÜDYO • ${useThree ? "3D WEBGL" : "HD 60 FPS"}</div>
      <h1 class="game-title">${escHtml(title)}</h1>
      <p class="desc">${escHtml(desc)}</p>
      <div class="ctrl-box"><strong>🕹️ Oynanış Tuşları:</strong><br/>${escHtml(instructions)}</div>
      <div class="stat-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:14px">
        <div class="stat-box"><span>EN İYİ SKOR</span><b id="startBest">0</b></div>
        <div class="stat-box"><span>KASA ALTIN</span><b id="startCoins" style="color:#fbbf24">0 🪙</b></div>
      </div>
      <div class="btn-row">
        <button class="play-btn" id="btnStart">▶ OYNA</button>
        ${skins.length ? `<button class="sec-btn gold-btn" id="btnGarage">🎨 GARAJ</button>` : ""}
      </div>
    </div>
  </div>

  <!-- GARAGE / SKINS OVERLAY -->
  <div class="overlay hide" id="garageOv">
    <div class="card">
      <div class="studio-badge">🎨 KOSTÜM & GARAJ</div>
      <h2 class="game-title" style="font-size:26px">Tarzını Seç</h2>
      <div style="font-size:13px;color:#fbbf24;font-weight:800;margin-bottom:4px">Kasan: <span id="garageCoins">0</span> 🪙</div>
      <div class="skin-grid" id="skinGrid"></div>
      <button class="play-btn" id="btnGarageClose">✓ TAMAM & OYNA</button>
    </div>
  </div>

  <!-- PAUSE OVERLAY -->
  <div class="overlay hide" id="pauseOv">
    <div class="card">
      <div class="studio-badge">⏸ DURAKLATILDI</div>
      <h2 class="game-title" style="font-size:28px">Mola Zamanı</h2>
      <div class="btn-row" style="margin-top:16px">
        <button class="play-btn" id="btnResume">▶ DEVAM ET</button>
        <button class="sec-btn" id="btnHome">🏠 MENÜ</button>
      </div>
    </div>
  </div>

  <!-- GAME OVER OVERLAY -->
  <div class="overlay hide" id="overOv">
    <div class="card">
      <div class="studio-badge" id="endBadge">🏁 TUR TAMAMLANDI</div>
      <h2 class="game-title" id="endTitle" style="font-size:30px">OYUN BİTTİ</h2>
      <div class="stars-row" id="endStars">⭐⭐☆</div>
      <div class="record-tag" id="endRecord" style="display:none">🏆 YENİ REKOR!</div>
      <div class="stat-grid">
        <div class="stat-box"><span>SKOR</span><b id="endScore">0</b></div>
        <div class="stat-box"><span>EN İYİ</span><b id="endBest">0</b></div>
        <div class="stat-box"><span>KAZANÇ</span><b id="endEarned" style="color:#fbbf24">+0 🪙</b></div>
      </div>
      <div class="btn-row">
        <button class="play-btn" id="btnRetry">🔄 TEKRAR OYNA</button>
        ${skins.length ? `<button class="sec-btn gold-btn" id="btnOverGarage">🎨</button>` : ""}
      </div>
    </div>
  </div>

  <div class="touch-bar auto-hide">${controlsHtml}</div>

  <script>
    (function(){
      const GAME_ID = 'jupki_pro_' + ${JSON.stringify(title)}.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const SKINS = ${JSON.stringify(skins)};
      const ACCENT = ${JSON.stringify(accent)};
      const ACCENT2 = ${JSON.stringify(accent2)};
      const BG1 = ${JSON.stringify(bg1)};
      const BG2 = ${JSON.stringify(bg2)};
      const START_LIVES = ${Math.max(1, Math.min(5, Number(startLives) || 3))};
      const SPEED_MULT = ${Math.max(0.5, Math.min(1.8, Number(speedMult) || 1))};

      // --- KALICI KAYIT (REKOR + ALTIN + AÇIK KOSTÜMLER) ---
      const store = {
        best: Number(localStorage.getItem(GAME_ID + '_best') || 0),
        coins: Number(localStorage.getItem(GAME_ID + '_coins') || 0),
        owned: JSON.parse(localStorage.getItem(GAME_ID + '_owned') || '["0"]'),
        skinIdx: Number(localStorage.getItem(GAME_ID + '_skin') || 0),
        muted: localStorage.getItem(GAME_ID + '_mute') === '1'
      };
      if (!store.owned.includes('0')) store.owned.push('0');
      function saveStore() {
        localStorage.setItem(GAME_ID + '_best', String(store.best));
        localStorage.setItem(GAME_ID + '_coins', String(store.coins));
        localStorage.setItem(GAME_ID + '_owned', JSON.stringify(store.owned));
        localStorage.setItem(GAME_ID + '_skin', String(store.skinIdx));
        localStorage.setItem(GAME_ID + '_mute', store.muted ? '1' : '0');
      }

      // --- ZENGİN PROSEDÜREL WEB AUDIO SES MOTORU ---
      let actx = null;
      function ensureAudio() {
        if (store.muted) return null;
        try {
          if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
          if (actx.state === 'suspended') actx.resume();
          return actx;
        } catch { return null; }
      }
      function tone(freq, dur, type, vol, slideTo) {
        const c = ensureAudio(); if (!c) return;
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, c.currentTime);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), c.currentTime + dur);
        g.gain.setValueAtTime(vol || 0.09, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        o.connect(g); g.connect(c.destination);
        o.start(); o.stop(c.currentTime + dur);
      }
      function noise(dur, vol, cutoff) {
        const c = ensureAudio(); if (!c) return;
        const len = Math.floor(c.sampleRate * dur);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = c.createBufferSource(); src.buffer = buf;
        const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = cutoff || 900;
        const g = c.createGain(); g.gain.setValueAtTime(vol || 0.14, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        src.connect(flt); flt.connect(g); g.connect(c.destination); src.start();
      }
      const PENT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
      const SFX = {
        click: () => tone(620, 0.05, 'triangle', 0.06, 820),
        coin: (combo) => { const f = PENT[Math.min(PENT.length - 1, (combo || 0) % PENT.length)]; tone(f, 0.11, 'sine', 0.09, f * 1.25); },
        perfect: (n) => { const f = 330 * Math.pow(1.06, Math.min(20, n || 0)); tone(f, 0.18, 'triangle', 0.11, f * 1.02); tone(f * 1.5, 0.14, 'sine', 0.06); },
        jump: () => tone(260, 0.14, 'sine', 0.09, 640),
        slide: () => noise(0.14, 0.08, 1200),
        laser: () => tone(880, 0.07, 'sawtooth', 0.05, 240),
        hit: () => { noise(0.16, 0.14, 700); tone(140, 0.16, 'sawtooth', 0.1, 55); },
        explode: () => { noise(0.32, 0.2, 520); tone(95, 0.3, 'sawtooth', 0.14, 32); },
        powerup: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.08), i * 55)); },
        goal: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.1), i * 65)); },
        gameover: () => { [392, 349, 311, 261].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'sawtooth', 0.08), i * 95)); }
      };

      // --- FX KATMANI (YÜZEN KOMBO YAZILARI + EKRAN FLAŞI + KONFETİ) ---
      const fxCanvas = document.getElementById('fxCanvas');
      const fxCtx = fxCanvas.getContext('2d');
      let W = window.innerWidth, H = window.innerHeight, DPR = Math.min(window.devicePixelRatio || 1, 2);
      function resizeFx() {
        W = window.innerWidth; H = window.innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2);
        fxCanvas.width = Math.floor(W * DPR); fxCanvas.height = Math.floor(H * DPR);
        fxCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      resizeFx();
      window.addEventListener('resize', resizeFx);

      const floats = [];
      const sparks = [];
      let flashAlpha = 0, flashColor = '#ffffff';
      function spawnFloat(x, y, text, color, size) {
        floats.push({ x: x == null ? W * 0.5 : x, y: y == null ? H * 0.38 : y, text, color: color || '#fde047', size: size || 22, life: 0.95, max: 0.95 });
      }
      function spawnSparks(x, y, color, count) {
        for (let i = 0; i < (count || 16); i++) {
          const a = Math.random() * Math.PI * 2, sp = 70 + Math.random() * 260;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.5 + Math.random() * 0.4, max: 0.9, color: color || ACCENT, r: 3 + Math.random() * 4 });
        }
      }
      function screenFlash(color, alpha) { flashColor = color || '#fff'; flashAlpha = Math.max(flashAlpha, alpha || 0.35); }
      function renderFx(dt) {
        fxCtx.clearRect(0, 0, W, H);
        if (flashAlpha > 0.005) {
          fxCtx.fillStyle = flashColor; fxCtx.globalAlpha = flashAlpha;
          fxCtx.fillRect(0, 0, W, H); fxCtx.globalAlpha = 1;
          flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const p = sparks[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * dt; p.life -= dt;
          if (p.life <= 0) { sparks.splice(i, 1); continue; }
          fxCtx.globalAlpha = Math.max(0, p.life / p.max);
          fxCtx.fillStyle = p.color; fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fxCtx.fill();
        }
        fxCtx.globalAlpha = 1;
        for (let i = floats.length - 1; i >= 0; i--) {
          const f = floats[i]; f.y -= 58 * dt; f.life -= dt;
          if (f.life <= 0) { floats.splice(i, 1); continue; }
          const t = f.life / f.max;
          const sc = t > 0.8 ? 1 + (1 - t) * 1.4 : 1;
          fxCtx.save();
          fxCtx.translate(f.x, f.y); fxCtx.scale(sc, sc);
          fxCtx.globalAlpha = Math.min(1, t * 1.6);
          fxCtx.font = '900 ' + f.size + 'px Fredoka, Outfit, sans-serif';
          fxCtx.textAlign = 'center';
          fxCtx.lineWidth = 5; fxCtx.strokeStyle = 'rgba(7,11,22,0.88)'; fxCtx.strokeText(f.text, 0, 0);
          fxCtx.fillStyle = f.color; fxCtx.fillText(f.text, 0, 0);
          fxCtx.restore();
        }
      }

      // --- ORTAK KONTROLLER (KLAVYE + DOKUNMATİK + SWIPE) ---
      const keys = {};
      window.addEventListener('keydown', (e) => {
        keys[e.code] = true;
        if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
        if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
      });
      window.addEventListener('keyup', (e) => { keys[e.code] = false; });

      function bindHold(id, code) {
        const el = document.getElementById(id); if (!el) return;
        const on = (e) => { e.preventDefault(); keys[code] = true; };
        const off = (e) => { e.preventDefault(); keys[code] = false; };
        el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
        el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
      }

      let swipeHandlers = null;
      let tsX = 0, tsY = 0;
      document.getElementById('stage').addEventListener('touchstart', (e) => {
        if (e.touches.length) { tsX = e.touches[0].clientX; tsY = e.touches[0].clientY; }
      }, { passive: true });
      document.getElementById('stage').addEventListener('touchend', (e) => {
        if (!swipeHandlers || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - tsX, dy = e.changedTouches[0].clientY - tsY;
        if (Math.hypot(dx, dy) < 28) { swipeHandlers.tap && swipeHandlers.tap(e.changedTouches[0]); return; }
        if (Math.abs(dx) > Math.abs(dy)) { dx > 0 ? swipeHandlers.right?.() : swipeHandlers.left?.(); }
        else { dy > 0 ? swipeHandlers.down?.() : swipeHandlers.up?.(); }
      }, { passive: true });

      // --- OYUN DURUMU & HUD ---
      const G = {
        state: 'menu', // menu | playing | paused | over
        score: 0, runCoins: 0, lives: 3, combo: 1, shake: 0,
        activeSkin: () => SKINS[store.skinIdx] || SKINS[0] || { name: 'Standart', color: ACCENT, color2: ACCENT2 },
        setHud: () => {
          document.getElementById('uiScore').textContent = Math.floor(G.score);
          document.getElementById('uiCoins').textContent = store.coins + G.runCoins;
          document.getElementById('uiLives').textContent = G.lives > 0 ? '❤️'.repeat(Math.min(5, G.lives)) : '💀';
          const cp = document.getElementById('uiComboPill');
          if (G.combo > 1) { document.getElementById('uiCombo').textContent = 'x' + G.combo; cp.classList.add('show'); }
          else cp.classList.remove('show');
          document.getElementById('startBest').textContent = store.best;
          document.getElementById('startCoins').textContent = store.coins + ' 🪙';
        },
        setPowerups: (list) => {
          document.getElementById('pwBar').innerHTML = (list || []).map((t) => '<div class="pw-tag">' + t + '</div>').join('');
        },
        addCoins: (n) => { G.runCoins += n; G.setHud(); },
        onReset: null,
        onSkinChange: null,
        gameOver: (opts) => {
          if (G.state === 'over') return;
          G.state = 'over';
          SFX.gameover();
          const finalScore = Math.floor(G.score);
          const isRec = finalScore > store.best;
          if (isRec) store.best = finalScore;
          store.coins += G.runCoins;
          saveStore();
          G.setHud();
          const stars = finalScore >= (opts?.star3 || 1500) ? '⭐⭐⭐' : finalScore >= (opts?.star2 || 500) ? '⭐⭐☆' : '⭐☆☆';
          document.getElementById('endTitle').textContent = (opts && opts.title) || 'OYUN BİTTİ';
          document.getElementById('endBadge').textContent = (opts && opts.badge) || '🏁 TUR TAMAMLANDI';
          document.getElementById('endStars').textContent = stars;
          document.getElementById('endRecord').style.display = isRec && finalScore > 0 ? 'inline-block' : 'none';
          document.getElementById('endScore').textContent = finalScore;
          document.getElementById('endBest').textContent = store.best;
          document.getElementById('endEarned').textContent = '+' + G.runCoins + ' 🪙';
          document.getElementById('overOv').classList.remove('hide');
        }
      };

      function startNow() {
        SFX.click();
        G.score = 0; G.runCoins = 0; G.lives = START_LIVES; G.combo = 1; G.shake = 0;
        G.state = 'playing';
        document.getElementById('startOv').classList.add('hide');
        document.getElementById('overOv').classList.add('hide');
        document.getElementById('garageOv').classList.add('hide');
        document.getElementById('pauseOv').classList.add('hide');
        G.setPowerups([]);
        if (G.onReset) G.onReset();
        G.setHud();
      }

      function togglePause() {
        if (G.state === 'playing') { G.state = 'paused'; document.getElementById('pauseOv').classList.remove('hide'); SFX.click(); }
        else if (G.state === 'paused') { G.state = 'playing'; document.getElementById('pauseOv').classList.add('hide'); SFX.click(); }
      }

      function renderGarage() {
        document.getElementById('garageCoins').textContent = store.coins;
        const grid = document.getElementById('skinGrid');
        grid.innerHTML = SKINS.map((sk, idx) => {
          const owned = store.owned.includes(String(idx));
          const active = store.skinIdx === idx;
          return '<div class="skin-card ' + (owned ? 'owned ' : '') + (active ? 'active' : '') + '" data-idx="' + idx + '">' +
            '<div class="skin-swatch" style="background:linear-gradient(135deg,' + sk.color + ',' + (sk.color2 || '#1e293b') + ')">' + (sk.icon || '⚡') + '</div>' +
            '<div class="skin-name">' + sk.name + '</div>' +
            '<div class="skin-price">' + (active ? '✓ SEÇİLİ' : owned ? 'SEÇ' : '🔒 ' + sk.price + ' 🪙') + '</div>' +
          '</div>';
        }).join('');
        grid.querySelectorAll('.skin-card').forEach((card) => {
          card.onclick = () => {
            const idx = Number(card.dataset.idx);
            const sk = SKINS[idx];
            if (store.owned.includes(String(idx))) {
              store.skinIdx = idx; saveStore(); SFX.click();
              if (G.onSkinChange) G.onSkinChange(sk);
              renderGarage();
            } else if (store.coins >= sk.price) {
              store.coins -= sk.price; store.owned.push(String(idx)); store.skinIdx = idx; saveStore();
              SFX.powerup(); spawnSparks(W / 2, H / 2, sk.color, 26);
              if (G.onSkinChange) G.onSkinChange(sk);
              renderGarage(); G.setHud();
            } else {
              SFX.hit(); spawnFloat(W / 2, H * 0.45, 'Yetersiz Altın! (' + sk.price + ' 🪙)', '#f43f5e', 18);
            }
          };
        });
      }

      document.getElementById('btnStart').onclick = startNow;
      document.getElementById('btnRetry').onclick = startNow;
      document.getElementById('btnPause').onclick = togglePause;
      document.getElementById('btnResume').onclick = togglePause;
      document.getElementById('btnHome').onclick = () => { G.state = 'menu'; document.getElementById('pauseOv').classList.add('hide'); document.getElementById('startOv').classList.remove('hide'); G.setHud(); };
      document.getElementById('btnSound').textContent = store.muted ? '🔇' : '🔊';
      document.getElementById('btnSound').onclick = () => {
        store.muted = !store.muted; saveStore();
        document.getElementById('btnSound').textContent = store.muted ? '🔇' : '🔊';
        if (!store.muted) SFX.click();
      };
      document.getElementById('btnFs').onclick = () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      };
      const openGar = () => { SFX.click(); renderGarage(); document.getElementById('garageOv').classList.remove('hide'); };
      document.getElementById('btnGarage')?.addEventListener('click', openGar);
      document.getElementById('btnOverGarage')?.addEventListener('click', openGar);
      document.getElementById('btnGarageClose')?.addEventListener('click', startNow);

      G.setHud();

      // --- OYUN MOTORU BAŞLAT ---
      const canvas = document.getElementById('stage');
      function boot() {
        ${useThree ? "if (typeof THREE === 'undefined') { setTimeout(boot, 120); return; }" : ""}
        ${gameJs}
      }
      boot();
    })();
  </script>
</body>
</html>`;
}

module.exports = { buildPokiShell, escHtml };
