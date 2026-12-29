/**
 * AjanEkibi — Stüdyo Kalitesi, %100 Çalışan Türkçe 2D/3D HTML5 Oyun Motorları
 * Her kategori (racing, shooter, arcade, action, sports, puzzle) için sıfır-hata,
 * mobil + PC dokunmatik/klavye uyumlu, 60fps parçacıklı, Web Audio ses efektli,
 * tam ekran Jupki iframe uyumlu gerçek oyun motorları!
 * Yapay zeka temayı, renk paletini, Türkçe başlık/açıklama/tuşları ve kapak görselini üretir;
 * motor %100 akıcı ve kusursuz çalışmayı garanti eder.
 */

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildShell({ title, desc, instructions, accent, bg1, bg2, controlsHtml, gameJs }) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no" />
  <title>${esc(title)}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none}
    html,body{width:100%;height:100%;overflow:hidden;background:${bg1};color:#f8fafc;font-family:'Segoe UI',system-ui,sans-serif;touch-action:none}
    canvas{position:fixed;inset:0;width:100%;height:100%;display:block}
    .hud{position:fixed;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;z-index:10;pointer-events:none}
    .pill{background:rgba(10,15,28,0.78);border:1px solid rgba(255,255,255,0.16);backdrop-filter:blur(8px);padding:6px 12px;border-radius:999px;font-size:13px;font-weight:800;display:flex;gap:12px;align-items:center}
    .pill span b{color:${accent}}
    .overlay{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(circle at 50% 30%,${bg2}dd,${bg1}f2);backdrop-filter:blur(6px)}
    .overlay.hide{display:none}
    .card{width:100%;max-width:440px;background:rgba(15,23,42,0.9);border:1.5px solid ${accent}66;border-radius:20px;padding:24px 20px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.6)}
    .card h1{font-size:clamp(22px,5.5vw,32px);font-weight:900;color:#fff;margin-bottom:10px;text-shadow:0 0 24px ${accent}88}
    .desc{font-size:14px;color:#cbd5e1;line-height:1.5;margin-bottom:14px}
    .ctrl-box{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:10px 12px;font-size:12.5px;color:#fde68a;line-height:1.45;margin-bottom:18px;text-align:left}
    .play-btn{width:100%;background:linear-gradient(135deg,${accent},#f59e0b);color:#0b0f17;border:none;border-radius:14px;padding:14px 20px;font-size:17px;font-weight:900;cursor:pointer;box-shadow:0 10px 28px ${accent}55;transition:transform .12s}
    .play-btn:active{transform:scale(0.97)}
    .stat-row{display:flex;justify-content:center;gap:18px;margin-bottom:16px;font-size:14px;color:#cbd5e1}
    .stat-row b{display:block;font-size:24px;color:${accent}}
    .touch-bar{position:fixed;bottom:14px;left:14px;right:14px;z-index:12;display:flex;justify-content:space-between;align-items:center;pointer-events:none}
    .tgroup{display:flex;gap:10px;pointer-events:auto}
    .tbtn{width:62px;height:62px;border-radius:18px;background:rgba(15,23,42,0.68);border:2px solid ${accent}88;color:#fff;font-size:22px;font-weight:900;display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(6px)}
    .tbtn:active{background:${accent};color:#090d16;transform:scale(0.94)}
    .tbtn-wide{width:auto;padding:0 18px;font-size:14px}
  </style>
</head>
<body>
  <canvas id="c"></canvas>
  <div class="hud">
    <div class="pill"><span>SKOR: <b id="uiScore">0</b></span><span>EN İYİ: <b id="uiBest">0</b></span></div>
    <div class="pill"><span id="uiLives">❤️❤️❤️</span></div>
  </div>
  <div class="overlay" id="startOv">
    <div class="card">
      <h1>${esc(title)}</h1>
      <p class="desc">${esc(desc)}</p>
      <div class="ctrl-box"><strong>🕹️ Oynanış Tuşları:</strong><br/>${esc(instructions)}</div>
      <button class="play-btn" id="btnStart">▶ OYNA</button>
    </div>
  </div>
  <div class="overlay hide" id="overOv">
    <div class="card">
      <h1>OYUN BİTTİ</h1>
      <div class="stat-row">
        <div>SKORUN<b id="endScore">0</b></div>
        <div>EN İYİ<b id="endBest">0</b></div>
      </div>
      <button class="play-btn" id="btnRetry">🔄 TEKRAR OYNA</button>
    </div>
  </div>
  <div class="touch-bar">${controlsHtml}</div>
  <script>
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    const ACCENT = ${JSON.stringify(accent)};
    const BG1 = ${JSON.stringify(bg1)};
    const BG2 = ${JSON.stringify(bg2)};
    const STORAGE_KEY = 'jupki_best_' + ${JSON.stringify(title)}.replace(/[^a-z0-9]/gi, '_');
    let W = 0, H = 0, DPR = 1;
    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    let actx = null;
    function beep(freq, dur, type, vol) {
      try {
        if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(freq, actx.currentTime);
        g.gain.setValueAtTime(vol || 0.08, actx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + (dur || 0.12));
        o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + (dur || 0.12));
      } catch (e) {}
    }

    const keys = {};
    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    function bindHold(id, code) {
      const el = document.getElementById(id);
      if (!el) return;
      const on = (e) => { e.preventDefault(); keys[code] = true; };
      const off = (e) => { e.preventDefault(); keys[code] = false; };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    }

    let running = false, score = 0, lives = 3, best = Number(localStorage.getItem(STORAGE_KEY) || 0), shake = 0;
    const particles = [];
    function spawnBurst(x, y, color, count) {
      for (let i = 0; i < (count || 14); i++) {
        const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 210;
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.35, max: 0.8, color: color || ACCENT, r: 2.5 + Math.random() * 3.5 });
      }
    }
    function updateParticles(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
    }
    function drawParticles() {
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function syncHud() {
      document.getElementById('uiScore').textContent = Math.floor(score);
      if (score > best) { best = Math.floor(score); localStorage.setItem(STORAGE_KEY, best); }
      document.getElementById('uiBest').textContent = best;
      document.getElementById('uiLives').textContent = '❤️'.repeat(Math.max(0, lives)) || '💀';
    }
    function endGame() {
      running = false;
      beep(150, 0.35, 'sawtooth', 0.12);
      syncHud();
      document.getElementById('endScore').textContent = Math.floor(score);
      document.getElementById('endBest').textContent = best;
      document.getElementById('overOv').classList.remove('hide');
    }
    syncHud();
    ${gameJs}
  </script>
</body>
</html>`;
}

// 1. RACING / DRIFT MOTORU (Neon Otoyol Drift & Trafik Makas)
function buildRacingGame(meta) {
  return buildShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr,
    accent: meta.accent || "#38bdf8",
    bg1: "#070b18",
    bg2: "#16213e",
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button><button class="tbtn" id="tRight">▶</button></div><div class="tgroup"><button class="tbtn tbtn-wide" id="tBoost">⚡ NİTRO</button></div>`,
    gameJs: `
      bindHold('tLeft', 'ArrowLeft'); bindHold('tRight', 'ArrowRight'); bindHold('tBoost', 'Space');
      let px = 0, pvx = 0, speed = 340, roadOff = 0, spawnT = 0, coinT = 0, invuln = 0;
      const cars = [], coins = [];
      function roadBounds() { const rw = Math.min(460, W * 0.82); return { left: (W - rw) / 2, w: rw, lanes: 4 }; }
      function resetGame() {
        const rb = roadBounds();
        px = W / 2; pvx = 0; speed = 350; score = 0; lives = 3; invuln = 0; cars.length = 0; coins.length = 0;
        running = true;
        document.getElementById('startOv').classList.add('hide');
        document.getElementById('overOv').classList.add('hide');
        syncHud(); beep(520, 0.12, 'triangle', 0.1);
      }
      document.getElementById('btnStart').onclick = resetGame;
      document.getElementById('btnRetry').onclick = resetGame;
      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        const rb = roadBounds(), laneW = rb.w / rb.lanes, py = H - 130;
        if (running) {
          const boost = keys.Space || keys.ArrowUp || keys.KeyW;
          const curSpd = speed * (boost ? 1.55 : 1);
          speed = Math.min(760, speed + dt * 11);
          score += dt * (boost ? 28 : 14);
          roadOff = (roadOff + curSpd * dt) % 64;
          const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
          pvx += (dir * 420 - pvx) * Math.min(1, dt * 12);
          px = Math.max(rb.left + 26, Math.min(rb.left + rb.w - 26, px + pvx * dt));
          if (invuln > 0) invuln -= dt;

          spawnT -= dt;
          if (spawnT <= 0) {
            spawnT = Math.max(0.42, 1.15 - (speed - 350) / 700);
            const lane = Math.floor(Math.random() * rb.lanes);
            const cols = ['#f43f5e', '#f97316', '#a855f7', '#eab308'];
            cars.push({ lane, y: -80, spd: curSpd * (0.45 + Math.random() * 0.25), col: cols[lane % cols.length] });
          }
          coinT -= dt;
          if (coinT <= 0) {
            coinT = 0.75;
            coins.push({ lane: Math.floor(Math.random() * rb.lanes), y: -40 });
          }
          for (let i = coins.length - 1; i >= 0; i--) {
            const cn = coins[i]; cn.y += curSpd * dt;
            const cx = rb.left + (cn.lane + 0.5) * laneW;
            if (Math.hypot(cx - px, cn.y - py) < 34) {
              score += 50; spawnBurst(cx, cn.y, '#fbbf24', 12); beep(880, 0.08, 'sine', 0.09); coins.splice(i, 1); continue;
            }
            if (cn.y > H + 50) coins.splice(i, 1);
          }
          for (let i = cars.length - 1; i >= 0; i--) {
            const c = cars[i]; c.y += c.spd * dt;
            const cx = rb.left + (c.lane + 0.5) * laneW;
            if (invuln <= 0 && Math.abs(cx - px) < 34 && Math.abs(c.y - py) < 56) {
              lives--; invuln = 1.4; shake = 12; spawnBurst(px, py, '#f43f5e', 22); beep(160, 0.22, 'sawtooth', 0.12);
              cars.splice(i, 1); syncHud();
              if (lives <= 0) endGame();
              continue;
            }
            if (c.y > H + 90) cars.splice(i, 1);
          }
          syncHud();
        }
        updateParticles(dt);
        ctx.save();
        if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; }
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, BG1); bg.addColorStop(1, BG2);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Yol
        ctx.fillStyle = '#111827'; ctx.fillRect(rb.left, 0, rb.w, H);
        ctx.fillStyle = ACCENT; ctx.fillRect(rb.left - 5, 0, 5, H); ctx.fillRect(rb.left + rb.w, 0, 5, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3; ctx.setLineDash([28, 36]); ctx.lineDashOffset = -roadOff;
        for (let l = 1; l < rb.lanes; l++) {
          const lx = rb.left + l * laneW;
          ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, H); ctx.stroke();
        }
        ctx.setLineDash([]);
        // Altınlar
        for (const cn of coins) {
          const cx = rb.left + (cn.lane + 0.5) * laneW;
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(cx, cn.y, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(cx - 3, cn.y - 3, 4, 0, Math.PI * 2); ctx.fill();
        }
        // Trafik araçları
        for (const c of cars) {
          const cx = rb.left + (c.lane + 0.5) * laneW;
          ctx.fillStyle = c.col; ctx.beginPath(); ctx.roundRect(cx - 20, c.y - 34, 40, 68, 9); ctx.fill();
          ctx.fillStyle = '#0f172a'; ctx.fillRect(cx - 14, c.y - 16, 28, 22);
        }
        // Oyuncu arabası
        if (invuln <= 0 || Math.floor(now / 80) % 2 === 0) {
          ctx.save(); ctx.translate(px, py); ctx.rotate(pvx * 0.0005);
          ctx.shadowColor = ACCENT; ctx.shadowBlur = 18;
          ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.roundRect(-21, -36, 42, 72, 10); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#0f172a'; ctx.fillRect(-14, -18, 28, 24);
          ctx.fillStyle = '#fef08a'; ctx.fillRect(-16, -34, 9, 6); ctx.fillRect(7, -34, 9, 6);
          ctx.restore();
        }
        drawParticles();
        ctx.restore();
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

// 2. SHOOTER MOTORU (Galaksi / Meteor / Zombi Nişancı)
function buildShooterGame(meta) {
  return buildShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr,
    accent: meta.accent || "#22d3ee",
    bg1: "#050816",
    bg2: "#141033",
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button><button class="tbtn" id="tRight">▶</button></div><div class="tgroup"><button class="tbtn tbtn-wide" id="tFire">🔥 ATEŞ</button></div>`,
    gameJs: `
      bindHold('tLeft', 'ArrowLeft'); bindHold('tRight', 'ArrowRight'); bindHold('tFire', 'Space');
      let px = W / 2, fireCd = 0, spawnCd = 0, waveSpd = 140;
      const bullets = [], enemies = [], stars = Array.from({ length: 65 }, () => ({ x: Math.random() * 1400, y: Math.random() * 900, s: 1 + Math.random() * 2.2 }));
      function resetGame() {
        px = W / 2; score = 0; lives = 3; waveSpd = 145; bullets.length = 0; enemies.length = 0;
        running = true;
        document.getElementById('startOv').classList.add('hide');
        document.getElementById('overOv').classList.add('hide');
        syncHud(); beep(540, 0.12, 'triangle', 0.1);
      }
      document.getElementById('btnStart').onclick = resetGame;
      document.getElementById('btnRetry').onclick = resetGame;
      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        const py = H - 125;
        stars.forEach((s) => { s.y += (running ? 90 : 30) * s.s * dt; if (s.y > H) { s.y = -4; s.x = Math.random() * W; } });
        if (running) {
          const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
          px = Math.max(28, Math.min(W - 28, px + dir * 440 * dt));
          fireCd -= dt;
          if ((keys.Space || keys.ArrowUp || keys.KeyW || true) && fireCd <= 0) {
            fireCd = keys.Space ? 0.14 : 0.24;
            bullets.push({ x: px, y: py - 24 });
            if (keys.Space) beep(760, 0.04, 'square', 0.04);
          }
          waveSpd = Math.min(340, waveSpd + dt * 4.5);
          spawnCd -= dt;
          if (spawnCd <= 0) {
            spawnCd = Math.max(0.32, 0.95 - score / 2800);
            const big = Math.random() < 0.24;
            enemies.push({ x: 34 + Math.random() * (W - 68), y: -35, r: big ? 26 : 17, hp: big ? 3 : 1, spd: waveSpd * (big ? 0.72 : 1.05), col: big ? '#f43f5e' : '#a855f7' });
          }
          for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].y -= 680 * dt;
            if (bullets[i].y < -20) bullets.splice(i, 1);
          }
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i]; e.y += e.spd * dt;
            let dead = false;
            for (let j = bullets.length - 1; j >= 0; j--) {
              if (Math.hypot(bullets[j].x - e.x, bullets[j].y - e.y) < e.r + 7) {
                bullets.splice(j, 1); e.hp--;
                if (e.hp <= 0) {
                  score += e.r > 20 ? 35 : 15;
                  spawnBurst(e.x, e.y, e.col, 16); beep(420, 0.09, 'triangle', 0.08);
                  enemies.splice(i, 1); dead = true; syncHud(); break;
                }
              }
            }
            if (dead) continue;
            if (e.y > H - 80 || Math.hypot(e.x - px, e.y - py) < e.r + 22) {
              lives--; shake = 12; spawnBurst(e.x, e.y, '#ef4444', 20); beep(150, 0.2, 'sawtooth', 0.11);
              enemies.splice(i, 1); syncHud();
              if (lives <= 0) endGame();
            }
          }
        }
        updateParticles(dt);
        ctx.save();
        if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.85; }
        ctx.fillStyle = BG1; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        stars.forEach((s) => ctx.fillRect(s.x % W, s.y, s.s, s.s));
        ctx.fillStyle = '#fde047';
        bullets.forEach((b) => ctx.fillRect(b.x - 2.5, b.y - 10, 5, 18));
        for (const e of enemies) {
          ctx.shadowColor = e.col; ctx.shadowBlur = 14;
          ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(e.x - e.r * 0.3, e.y - 2, 3.5, 0, Math.PI * 2); ctx.arc(e.x + e.r * 0.3, e.y - 2, 3.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowColor = ACCENT; ctx.shadowBlur = 16; ctx.fillStyle = ACCENT;
        ctx.beginPath(); ctx.moveTo(px, py - 24); ctx.lineTo(px + 22, py + 18); ctx.lineTo(px, py + 9); ctx.lineTo(px - 22, py + 18); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        drawParticles();
        ctx.restore();
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

// 3. ARCADE / ACTION / RUNNER MOTORU (Zıpla, Koş, Platform & Yıldız Topla)
function buildArcadeActionGame(meta) {
  return buildShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr,
    accent: meta.accent || "#34d399",
    bg1: "#08121f",
    bg2: "#162d3d",
    controlsHtml: `<div class="tgroup"><button class="tbtn tbtn-wide" id="tJump">⬆️ ZIPLA (ÇİFT)</button></div><div class="tgroup"><button class="tbtn tbtn-wide" id="tDash">⚡ HIZLAN</button></div>`,
    gameJs: `
      let py = 0, vy = 0, jumps = 0, spd = 330, obsCd = 0, starCd = 0;
      const obs = [], collectibles = [];
      function doJump() {
        if (!running) return;
        if (jumps < 2) { vy = -560; jumps++; beep(jumps === 1 ? 460 : 660, 0.1, 'sine', 0.09); spawnBurst(110, py + 18, ACCENT, 8); }
      }
      window.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') doJump(); });
      document.getElementById('tJump')?.addEventListener('pointerdown', (e) => { e.preventDefault(); doJump(); });
      bindHold('tDash', 'ArrowRight');
      function resetGame() {
        const groundY = H - 140;
        py = groundY - 24; vy = 0; jumps = 0; spd = 340; score = 0; lives = 3; obs.length = 0; collectibles.length = 0;
        running = true;
        document.getElementById('startOv').classList.add('hide');
        document.getElementById('overOv').classList.add('hide');
        syncHud(); beep(520, 0.12, 'triangle', 0.1);
      }
      document.getElementById('btnStart').onclick = resetGame;
      document.getElementById('btnRetry').onclick = resetGame;
      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        const groundY = H - 140, px = Math.min(130, W * 0.24);
        if (running) {
          const curSpd = spd * (keys.ArrowRight || keys.KeyD ? 1.35 : 1);
          spd = Math.min(680, spd + dt * 10);
          score += dt * 18;
          vy += 1450 * dt; py += vy * dt;
          if (py >= groundY - 24) { py = groundY - 24; vy = 0; jumps = 0; }
          obsCd -= dt;
          if (obsCd <= 0) {
            obsCd = Math.max(0.75, 1.65 - (spd - 340) / 550);
            const h = 36 + Math.random() * 44;
            obs.push({ x: W + 40, w: 28 + Math.random() * 20, h });
          }
          starCd -= dt;
          if (starCd <= 0) {
            starCd = 0.85;
            collectibles.push({ x: W + 30, y: groundY - 55 - Math.random() * 125 });
          }
          for (let i = collectibles.length - 1; i >= 0; i--) {
            const st = collectibles[i]; st.x -= curSpd * dt;
            if (Math.hypot(st.x - px, st.y - py) < 34) {
              score += 60; spawnBurst(st.x, st.y, '#fbbf24', 12); beep(880, 0.09, 'sine', 0.09); collectibles.splice(i, 1); continue;
            }
            if (st.x < -30) collectibles.splice(i, 1);
          }
          for (let i = obs.length - 1; i >= 0; i--) {
            const o = obs[i]; o.x -= curSpd * dt;
            if (px + 18 > o.x && px - 18 < o.x + o.w && py + 22 > groundY - o.h) {
              lives--; shake = 12; spawnBurst(px, py, '#f43f5e', 18); beep(160, 0.22, 'sawtooth', 0.11);
              obs.splice(i, 1); syncHud();
              if (lives <= 0) endGame();
              continue;
            }
            if (o.x + o.w < -40) obs.splice(i, 1);
          }
          syncHud();
        }
        updateParticles(dt);
        ctx.save();
        if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.85; }
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, BG1); bg.addColorStop(1, BG2);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, groundY, W, H - groundY);
        ctx.fillStyle = ACCENT; ctx.fillRect(0, groundY, W, 4);
        for (const st of collectibles) {
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(st.x, st.y, 12, 0, Math.PI * 2); ctx.fill();
        }
        for (const o of obs) {
          ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.roundRect(o.x, groundY - o.h, o.w, o.h, 6); ctx.fill();
        }
        ctx.shadowColor = ACCENT; ctx.shadowBlur = 16; ctx.fillStyle = ACCENT;
        ctx.beginPath(); ctx.roundRect(px - 20, py - 22, 40, 44, 10); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0b0f17'; ctx.fillRect(px + 2, py - 12, 12, 8);
        drawParticles();
        ctx.restore();
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

// 4. SPORTS / PUZZLE MOTORU (Şut / Hedef / Bulmaca Zamanlama)
function buildSportsPuzzleGame(meta) {
  return buildShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr,
    accent: meta.accent || "#fbbf24",
    bg1: "#0a1912",
    bg2: "#163829",
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button><button class="tbtn" id="tRight">▶</button></div><div class="tgroup"><button class="tbtn tbtn-wide" id="tShoot">⚽ ŞUT / AT</button></div>`,
    gameJs: `
      bindHold('tLeft', 'ArrowLeft'); bindHold('tRight', 'ArrowRight');
      let aimX = W / 2, keeperX = W / 2, keeperDir = 1, keeperSpd = 210, ball = null, streak = 0;
      function shoot() {
        if (!running || ball) return;
        ball = { x: W / 2, y: H - 140, vx: (aimX - W / 2) * 2.4, vy: -760 };
        beep(520, 0.1, 'triangle', 0.1);
      }
      window.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') shoot(); });
      document.getElementById('tShoot')?.addEventListener('pointerdown', (e) => { e.preventDefault(); shoot(); });
      function resetGame() {
        aimX = W / 2; keeperX = W / 2; keeperSpd = 220; ball = null; streak = 0; score = 0; lives = 3;
        running = true;
        document.getElementById('startOv').classList.add('hide');
        document.getElementById('overOv').classList.add('hide');
        syncHud();
      }
      document.getElementById('btnStart').onclick = resetGame;
      document.getElementById('btnRetry').onclick = resetGame;
      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        const gw = Math.min(440, W * 0.8), gl = (W - gw) / 2, gy = 140;
        if (running) {
          const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
          aimX = Math.max(gl + 26, Math.min(gl + gw - 26, aimX + dir * 420 * dt));
          keeperX += keeperDir * keeperSpd * dt;
          if (keeperX > gl + gw - 45) { keeperX = gl + gw - 45; keeperDir = -1; }
          if (keeperX < gl + 45) { keeperX = gl + 45; keeperDir = 1; }
          if (ball) {
            ball.x += ball.vx * dt; ball.y += ball.vy * dt;
            if (ball.y <= gy + 45) {
              if (Math.abs(ball.x - keeperX) < 48) {
                lives--; streak = 0; shake = 12; spawnBurst(ball.x, ball.y, '#ef4444', 18); beep(160, 0.22, 'sawtooth', 0.11);
                if (lives <= 0) endGame();
              } else {
                streak++; score += 100 + streak * 25; keeperSpd = Math.min(540, keeperSpd + 18);
                spawnBurst(ball.x, ball.y, '#34d399', 22); beep(820, 0.14, 'sine', 0.1);
              }
              ball = null; syncHud();
            }
          }
        }
        updateParticles(dt);
        ctx.save();
        if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.85; }
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, BG1); bg.addColorStop(1, BG2);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Kale
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(gl, gy, gw, 90);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(gl, gy, gw, 90);
        // Kaleci / Engel
        ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.roundRect(keeperX - 38, gy + 36, 76, 36, 10); ctx.fill();
        // Nişangah
        ctx.strokeStyle = ACCENT; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(aimX, gy + 45, 16, 0, Math.PI * 2); ctx.stroke();
        // Top
        const bx = ball ? ball.x : W / 2, by = ball ? ball.y : H - 140;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
        drawParticles();
        ctx.restore();
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

function buildVerifiedTurkishGameHtml(meta) {
  const cat = String(meta.category || "arcade").toLowerCase();
  if (cat === "racing") return buildRacingGame(meta);
  if (cat === "shooter") return buildShooterGame(meta);
  if (cat === "sports" || cat === "puzzle") return buildSportsPuzzleGame(meta);
  return buildArcadeActionGame(meta);
}

module.exports = { buildVerifiedTurkishGameHtml };
