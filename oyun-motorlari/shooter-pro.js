/**
 * Poki-Sınıfı HD Uzay / Siber Nişancı & Boss Savaşı Motoru (Sky Force / Space Waves)
 * - Çok katmanlı nebula & yıldız paralaksı, detaylı çift motorlu savaş uçağı
 * - Fare/parmakla doğrudan akıcı uçuş + WASD/Ok tuşları
 * - Dalga + Çok Taretli Dev BOSS savaşları (Boss Can Barı)
 * - Güçlendirmeler (Üçlü Lazer, Plazma Hızı, Kalkan, Can) + 4 açılabilir uzay gemisi
 */
const { buildPokiShell } = require("./poki-shell");

function buildShooterPro(meta) {
  const skins = [
    { name: "Yıldız Avcısı", icon: "🚀", color: "#38bdf8", color2: "#0284c7", price: 0 },
    { name: "Kızıl Şahin", icon: "🔥", color: "#f43f5e", color2: "#be123c", price: 80 },
    { name: "Plazma Hayalet", icon: "⚡", color: "#a855f7", color2: "#6d28d9", price: 180 },
    { name: "Altın Dreadnought", icon: "👑", color: "#fbbf24", color2: "#b45309", price: 320 }
  ];

  return buildPokiShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr || "Bilgisayar: Fareyle sürükle veya WASD/Ok tuşlarıyla uç (otomatik ateş + Boşluk ile Hiper Atış). Mobil: Parmağınla gemiyi doğrudan yönlendir.",
    accent: meta.accent || "#38bdf8",
    accent2: "#f472b6",
    bg1: "#040714",
    bg2: "#151238",
    startLives: meta.startLives,
    speedMult: meta.speedMult,
    useThree: false,
    skins,
    hudExtraHtml: `<div class="pill"><span>🌊</span> <b id="uiWave">DALGA 1</b></div>`,
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button><button class="tbtn" id="tRight">▶</button></div><div class="tgroup"><button class="tbtn tbtn-wide" id="tBoost">🔥 HİPER</button></div>`,
    gameJs: `
      bindHold('tLeft', 'ArrowLeft');
      bindHold('tRight', 'ArrowRight');
      bindHold('tBoost', 'Space');

      const ctx = canvas.getContext('2d');
      function resize() {
        canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      resize(); window.addEventListener('resize', resize);

      // Paralaks Yıldızlar + Nebula Bulutları
      const stars = Array.from({ length: 110 }, () => ({
        x: Math.random() * 1600, y: Math.random() * 1000,
        z: 0.6 + Math.random() * 2.4, a: 0.35 + Math.random() * 0.65
      }));
      const nebulas = [
        { x: 0.25, y: 0.3, r: 240, col: 'rgba(56,189,248,0.11)' },
        { x: 0.78, y: 0.6, r: 280, col: 'rgba(168,85,247,0.12)' },
        { x: 0.5, y: 0.15, r: 210, col: 'rgba(244,63,94,0.08)' }
      ];

      let px = W / 2, py = H - 135, vx = 0, ptrDown = false, ptrX = W / 2, ptrY = H - 135;
      let wave = 1, waveKills = 0, waveGoal = 14, boss = null;
      let fireCd = 0, spawnCd = 0, tripleT = 0, rapidT = 0, shieldHits = 0, invuln = 0, comboT = 0;
      const pBullets = [], eBullets = [], enemies = [], drops = [], trails = [];

      canvas.addEventListener('pointerdown', (e) => { ptrDown = true; ptrX = e.clientX; ptrY = e.clientY; });
      window.addEventListener('pointermove', (e) => { if (ptrDown) { ptrX = e.clientX; ptrY = e.clientY; } });
      window.addEventListener('pointerup', () => { ptrDown = false; });

      G.onReset = () => {
        px = W / 2; py = H - 135; vx = 0;
        wave = 1; waveKills = 0; waveGoal = 14; boss = null;
        fireCd = 0; spawnCd = 0.6; tripleT = 0; rapidT = 0; shieldHits = 1; invuln = 0; comboT = 0;
        pBullets.length = 0; eBullets.length = 0; enemies.length = 0; drops.length = 0; trails.length = 0;
        document.getElementById('uiWave').textContent = 'DALGA 1';
      };

      function spawnBoss() {
        const hp = 36 + wave * 22;
        boss = { x: W / 2, y: -90, targetY: 118, w: 150, h: 72, hp, maxHp: hp, dir: 1, fireT: 1.2, phase: 0 };
        SFX.powerup(); screenFlash('#f43f5e', 0.25);
        spawnFloat(W / 2, H * 0.35, '⚠️ DALGA ' + wave + ' BOSS GELİYOR!', '#f43f5e', 26);
      }

      function spawnEnemy() {
        const r = Math.random();
        const pad = 42;
        const x = pad + Math.random() * Math.max(80, W - pad * 2);
        if (r < 0.45) {
          enemies.push({ type: 'scout', x, y: -30, r: 19, hp: 1 + Math.floor(wave / 3), maxHp: 1 + Math.floor(wave / 3), spd: 135 + wave * 14, t: Math.random() * 6, col: '#a855f7', fireT: 2.2 });
        } else if (r < 0.78) {
          enemies.push({ type: 'heavy', x, y: -40, r: 28, hp: 3 + Math.floor(wave / 2), maxHp: 3 + Math.floor(wave / 2), spd: 90 + wave * 10, t: 0, col: '#f43f5e', fireT: 1.7 });
        } else {
          enemies.push({ type: 'dasher', x, y: -30, r: 20, hp: 2, maxHp: 2, spd: 210 + wave * 18, t: 0, col: '#fb923c', fireT: 99 });
        }
      }

      function maybeDrop(x, y) {
        if (Math.random() < 0.32) drops.push({ x, y, type: 'coin', vy: 120 });
        else if (Math.random() < 0.14) {
          const ts = ['triple', 'rapid', 'shield', 'heal'];
          drops.push({ x, y, type: ts[Math.floor(Math.random() * ts.length)], vy: 115 });
        }
      }

      function drawShip(x, y, tilt, col1, col2) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);
        // Motor alevi
        const fl = 14 + Math.random() * 14;
        const fg = ctx.createLinearGradient(0, 14, 0, 14 + fl);
        fg.addColorStop(0, '#fef08a'); fg.addColorStop(0.5, col1); fg.addColorStop(1, 'transparent');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.moveTo(-9, 16); ctx.lineTo(-4, 16 + fl); ctx.lineTo(0, 16); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(4, 16 + fl); ctx.lineTo(9, 16); ctx.fill();

        // Kanatlar
        ctx.shadowColor = col1; ctx.shadowBlur = 18;
        ctx.fillStyle = col2;
        ctx.beginPath();
        ctx.moveTo(0, -28); ctx.lineTo(28, 16); ctx.lineTo(14, 20); ctx.lineTo(0, 10);
        ctx.lineTo(-14, 20); ctx.lineTo(-28, 16); ctx.closePath(); ctx.fill();
        // Gövde
        ctx.fillStyle = col1;
        ctx.beginPath();
        ctx.moveTo(0, -32); ctx.lineTo(11, 14); ctx.lineTo(0, 20); ctx.lineTo(-11, 14); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        // Kokpit camı
        const cg = ctx.createLinearGradient(0, -16, 0, 4);
        cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, '#0ea5e9');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.ellipse(0, -6, 5, 11, 0, 0, Math.PI * 2); ctx.fill();

        if (shieldHits > 0) {
          ctx.strokeStyle = 'rgba(56,189,248,0.85)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      function hitPlayer() {
        if (invuln > 0) return;
        if (shieldHits > 0) {
          shieldHits = 0; invuln = 1.0; G.shake = 10; SFX.explode(); screenFlash('#38bdf8', 0.3);
          spawnFloat(px, py - 30, '🛡️ KALKAN KURTARDI!', '#38bdf8', 20);
        } else {
          G.lives--; G.combo = 1; invuln = 1.5; G.shake = 16; SFX.explode(); screenFlash('#ef4444', 0.4);
          spawnSparks(px, py, '#ef4444', 24); G.setHud();
          if (G.lives <= 0) G.gameOver({ star2: 1200, star3: 3200 });
        }
      }

      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;

        stars.forEach((s) => { s.y += (G.state === 'playing' ? 95 : 32) * s.z * dt; if (s.y > H) { s.y = -4; s.x = Math.random() * W; } });

        if (G.state === 'playing') {
          if (invuln > 0) invuln -= dt;
          if (tripleT > 0) tripleT -= dt;
          if (rapidT > 0) rapidT -= dt;
          if (comboT > 0) { comboT -= dt; if (comboT <= 0) { G.combo = 1; G.setHud(); } }

          // Hareket (Parmak/Fare VEYA Klavye)
          const oldX = px;
          if (ptrDown) {
            px += (ptrX - px) * Math.min(1, dt * 16);
            py += (Math.max(H * 0.35, Math.min(H - 85, ptrY - 36)) - py) * Math.min(1, dt * 14);
          } else {
            const dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
            const dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
            px += dx * 480 * dt; py += dy * 380 * dt;
          }
          px = Math.max(30, Math.min(W - 30, px));
          py = Math.max(H * 0.35, Math.min(H - 95, py));
          vx = (px - oldX) / Math.max(0.001, dt);

          // Ateş
          fireCd -= dt;
          const fireRate = (rapidT > 0 || keys.Space) ? 0.11 : 0.18;
          if (fireCd <= 0) {
            fireCd = fireRate;
            if (tripleT > 0) {
              pBullets.push({ x: px, y: py - 28, vx: 0, vy: -760, col: '#fde047' });
              pBullets.push({ x: px - 16, y: py - 14, vx: -115, vy: -720, col: '#38bdf8' });
              pBullets.push({ x: px + 16, y: py - 14, vx: 115, vy: -720, col: '#38bdf8' });
            } else {
              pBullets.push({ x: px - 10, y: py - 20, vx: 0, vy: -760, col: '#fde047' });
              pBullets.push({ x: px + 10, y: py - 20, vx: 0, vy: -760, col: '#fde047' });
            }
            if (keys.Space || rapidT > 0) SFX.laser();
          }

          // Dalga & Boss Yönetimi
          if (!boss) {
            if (waveKills >= waveGoal) spawnBoss();
            else {
              spawnCd -= dt;
              if (spawnCd <= 0) { spawnCd = Math.max(0.32, 0.95 - wave * 0.08); spawnEnemy(); }
            }
          } else {
            if (boss.y < boss.targetY) boss.y += 120 * dt;
            else {
              boss.x += boss.dir * (110 + wave * 18) * dt;
              if (boss.x < 95) { boss.x = 95; boss.dir = 1; }
              if (boss.x > W - 95) { boss.x = W - 95; boss.dir = -1; }
              boss.fireT -= dt;
              if (boss.fireT <= 0) {
                boss.fireT = Math.max(0.55, 1.25 - wave * 0.08);
                boss.phase = (boss.phase + 1) % 3;
                const count = boss.phase === 0 ? 5 : 3;
                for (let k = 0; k < count; k++) {
                  const ang = Math.PI / 2 + (k - (count - 1) / 2) * 0.28;
                  eBullets.push({ x: boss.x, y: boss.y + 28, vx: Math.cos(ang) * 280, vy: Math.sin(ang) * 280 });
                }
              }
            }
          }

          // Oyuncu Mermileri
          for (let i = pBullets.length - 1; i >= 0; i--) {
            const b = pBullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.y < -20 || b.x < -20 || b.x > W + 20) { pBullets.splice(i, 1); continue; }
            if (boss && Math.abs(b.x - boss.x) < boss.w * 0.52 && Math.abs(b.y - boss.y) < boss.h * 0.55) {
              boss.hp--; pBullets.splice(i, 1); spawnSparks(b.x, b.y, '#fde047', 4);
              if (boss.hp <= 0) {
                const reward = 500 * wave;
                G.score += reward; G.addCoins(18); SFX.goal(); screenFlash('#fbbf24', 0.45); G.shake = 18;
                spawnSparks(boss.x, boss.y, '#fbbf24', 42);
                spawnFloat(boss.x, boss.y, '💥 BOSS YOK EDİLDİ! +' + reward, '#fde047', 26);
                boss = null; wave++; waveKills = 0; waveGoal = 14 + wave * 4;
                document.getElementById('uiWave').textContent = 'DALGA ' + wave;
                G.setHud();
              }
              continue;
            }
            for (let j = enemies.length - 1; j >= 0; j--) {
              const e = enemies[j];
              if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 8) {
                pBullets.splice(i, 1); e.hp--;
                if (e.hp <= 0) {
                  G.combo = Math.min(8, G.combo + 1); comboT = 2.6;
                  const pts = (e.type === 'heavy' ? 60 : 25) * G.combo;
                  G.score += pts; waveKills++;
                  SFX.hit(); spawnSparks(e.x, e.y, e.col, 16);
                  maybeDrop(e.x, e.y);
                  enemies.splice(j, 1); G.setHud();
                } else spawnSparks(b.x, b.y, '#fff', 4);
                break;
              }
            }
          }

          // Düşmanlar
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i]; e.t += dt; e.y += e.spd * dt;
            if (e.type === 'scout') e.x += Math.sin(e.t * 3.5) * 110 * dt;
            e.x = Math.max(24, Math.min(W - 24, e.x));
            e.fireT -= dt;
            if (e.fireT <= 0 && e.y > 20 && e.y < H * 0.65) {
              e.fireT = 2.1;
              const ang = Math.atan2(py - e.y, px - e.x);
              eBullets.push({ x: e.x, y: e.y + e.r, vx: Math.cos(ang) * 240, vy: Math.sin(ang) * 240 });
            }
            if (Math.hypot(e.x - px, e.y - py) < e.r + 22) {
              enemies.splice(i, 1); hitPlayer(); continue;
            }
            if (e.y > H + 50) enemies.splice(i, 1);
          }

          // Düşman Mermileri
          for (let i = eBullets.length - 1; i >= 0; i--) {
            const b = eBullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
            if (Math.hypot(b.x - px, b.y - py) < 22) { eBullets.splice(i, 1); hitPlayer(); continue; }
            if (b.y > H + 20 || b.x < -20 || b.x > W + 20) eBullets.splice(i, 1);
          }

          // Düşen Güçlendirmeler & Altınlar
          for (let i = drops.length - 1; i >= 0; i--) {
            const d = drops[i]; d.y += d.vy * dt;
            if (Math.hypot(d.x - px, d.y - py) < 34) {
              if (d.type === 'coin') { G.addCoins(2); G.score += 40; SFX.coin(G.combo); }
              else {
                SFX.powerup();
                if (d.type === 'triple') { tripleT = 9; spawnFloat(px, py - 30, '🔫 ÜÇLÜ LAZER!', '#38bdf8', 22); }
                else if (d.type === 'rapid') { rapidT = 8; spawnFloat(px, py - 30, '⚡ HİPER ATEŞ!', '#fbbf24', 22); }
                else if (d.type === 'shield') { shieldHits = 1; spawnFloat(px, py - 30, '🛡️ KALKAN!', '#34d399', 22); }
                else if (d.type === 'heal') { G.lives = Math.min(5, G.lives + 1); spawnFloat(px, py - 30, '❤️ +1 CAN!', '#f43f5e', 22); }
              }
              G.setHud(); drops.splice(i, 1); continue;
            }
            if (d.y > H + 30) drops.splice(i, 1);
          }

          const pws = [];
          if (tripleT > 0) pws.push('🔫 Üçlü Lazer ' + Math.ceil(tripleT) + 's');
          if (rapidT > 0) pws.push('⚡ Hiper Ateş ' + Math.ceil(rapidT) + 's');
          if (shieldHits > 0) pws.push('🛡️ Kalkan');
          G.setPowerups(pws);
        }

        // --- ÇİZİM ---
        ctx.save();
        if (G.shake > 0) { ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake); G.shake *= 0.85; }
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, BG1); bg.addColorStop(1, BG2);
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        for (const n of nebulas) {
          const rg = ctx.createRadialGradient(n.x * W, n.y * H, 10, n.x * W, n.y * H, n.r);
          rg.addColorStop(0, n.col); rg.addColorStop(1, 'transparent');
          ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        }
        for (const s of stars) {
          ctx.fillStyle = 'rgba(255,255,255,' + s.a + ')';
          ctx.fillRect(s.x % W, s.y, s.z, s.z * 1.6);
        }

        // Düşenler
        for (const d of drops) {
          ctx.save(); ctx.translate(d.x, d.y);
          ctx.fillStyle = d.type === 'coin' ? '#fbbf24' : '#38bdf8';
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(0, 0, d.type === 'coin' ? 10 : 15, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(d.type === 'coin' ? '🪙' : d.type === 'triple' ? '🔫' : d.type === 'rapid' ? '⚡' : d.type === 'shield' ? '🛡️' : '❤️', 0, 1);
          ctx.restore();
        }

        // Mermiler
        for (const b of pBullets) {
          ctx.shadowColor = b.col; ctx.shadowBlur = 10; ctx.fillStyle = b.col;
          ctx.beginPath(); ctx.roundRect(b.x - 2.5, b.y - 11, 5, 22, 3); ctx.fill();
        }
        ctx.shadowBlur = 0;
        for (const b of eBullets) {
          ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 10; ctx.fillStyle = '#fda4af';
          ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Düşmanlar
        for (const e of enemies) {
          ctx.save(); ctx.translate(e.x, e.y);
          ctx.shadowColor = e.col; ctx.shadowBlur = 16; ctx.fillStyle = e.col;
          ctx.beginPath();
          ctx.moveTo(0, e.r); ctx.lineTo(e.r * 0.95, -e.r * 0.5); ctx.lineTo(0, -e.r * 0.95); ctx.lineTo(-e.r * 0.95, -e.r * 0.5);
          ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, 0, e.r * 0.36, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(0, 0, e.r * 0.16, 0, Math.PI * 2); ctx.fill();
          if (e.maxHp > 1 && e.hp < e.maxHp) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-20, -e.r - 10, 40, 5);
            ctx.fillStyle = '#4ade80'; ctx.fillRect(-20, -e.r - 10, 40 * (e.hp / e.maxHp), 5);
          }
          ctx.restore();
        }

        // BOSS Çizimi + Can Barı
        if (boss) {
          ctx.save(); ctx.translate(boss.x, boss.y);
          ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 26;
          const bg2 = ctx.createLinearGradient(-75, -35, 75, 35);
          bg2.addColorStop(0, '#be123c'); bg2.addColorStop(0.5, '#f43f5e'); bg2.addColorStop(1, '#7c3aed');
          ctx.fillStyle = bg2;
          ctx.beginPath();
          ctx.moveTo(-75, -20); ctx.lineTo(-42, -36); ctx.lineTo(42, -36); ctx.lineTo(75, -20);
          ctx.lineTo(54, 30); ctx.lineTo(0, 40); ctx.lineTo(-54, 30); ctx.closePath(); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(0, 2, 16, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, 2, 8, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          // Üst Boss Barı
          const bw = Math.min(340, W * 0.72), bx = (W - bw) / 2;
          ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.beginPath(); ctx.roundRect(bx, 60, bw, 12, 6); ctx.fill();
          ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.roundRect(bx + 2, 62, (bw - 4) * Math.max(0, boss.hp / boss.maxHp), 8, 4); ctx.fill();
        }

        // Oyuncu Gemisi
        const sk = G.activeSkin();
        if (invuln <= 0 || Math.floor(now / 70) % 2 === 0) {
          drawShip(px, py, Math.max(-0.35, Math.min(0.35, vx * 0.0007)), sk.color, sk.color2 || '#1d4ed8');
        }
        ctx.restore();
        renderFx(dt);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

module.exports = { buildShooterPro };
