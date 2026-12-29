/**
 * Poki-Sınıfı HD Gökyüzü Zıplama & Parkur Motoru (Doodle Jump / Cyber Hopper Pro)
 * - Ezilip uzayan (squash & stretch) sevimli animasyonlu karakter, göz takibi, parlayan atkı izi
 * - Yükseldikçe değişen 4 gökyüzü biyomu: Şehir Bulutları → Gün Batımı → Stratosfer → Uzay İstasyonu
 * - Hareketli platformlar, kırılan cam bloklar, Süper Trambolin yayları, Jetpack, Kalkan ve ezilebilir dronlar!
 */
const { buildPokiShell } = require("./poki-shell");

function buildSkyHopPro(meta) {
  const skins = [
    { name: "Siber Zıpzıp", icon: "👾", color: "#34d399", color2: "#059669", price: 0 },
    { name: "Ninja Kedi", icon: "🐱", color: "#f472b6", color2: "#db2777", price: 70 },
    { name: "Uzay Astronotu", icon: "🧑‍🚀", color: "#38bdf8", color2: "#2563eb", price: 150 },
    { name: "Altın Ejder", icon: "🐉", color: "#fbbf24", color2: "#d97706", price: 280 }
  ];

  return buildPokiShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr || "Bilgisayar: Sol/Sağ Ok veya A/D ile havada yön ver. Mobil: Parmağınla ekranda sola/sağa sürükle veya alttaki okları kullan. Yay ve Jetpackleri kap!",
    accent: meta.accent || "#34d399",
    accent2: "#38bdf8",
    bg1: "#0c1936",
    bg2: "#1e3a5f",
    useThree: false,
    skins,
    hudExtraHtml: `<div class="pill"><span>☁️</span> <b id="uiAlt">0 m</b></div>`,
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button></div><div class="tgroup"><button class="tbtn" id="tRight">▶</button></div>`,
    gameJs: `
      bindHold('tLeft', 'ArrowLeft');
      bindHold('tRight', 'ArrowRight');

      const ctx = canvas.getContext('2d');
      function resize() {
        canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      resize(); window.addEventListener('resize', resize);

      let px = W / 2, py = H - 180, vx = 0, vy = -650, camY = 0, maxH = 0;
      let squash = 1, jetT = 0, shield = false, ptrX = null;
      const plats = [], items = [], drones = [], trail = [];

      canvas.addEventListener('pointerdown', (e) => { ptrX = e.clientX; });
      window.addEventListener('pointermove', (e) => { if (ptrX !== null) ptrX = e.clientX; });
      window.addEventListener('pointerup', () => { ptrX = null; });

      function arenaBounds() {
        const aw = Math.min(520, W);
        return { l: (W - aw) / 2, w: aw };
      }

      function spawnPlatform(y) {
        const ab = arenaBounds();
        const pw = 84 + Math.random() * 24;
        const x = ab.l + 14 + Math.random() * Math.max(20, ab.w - pw - 28);
        const alt = Math.max(0, -y / 40);
        const r = Math.random();
        let kind = 'solid';
        if (alt > 18 && r < 0.25) kind = 'move';
        else if (alt > 10 && r < 0.42) kind = 'fragile';
        const p = { x, y, w: pw, h: 15, kind, dir: Math.random() < 0.5 ? 1 : -1, spd: 85 + Math.random() * 75, broken: false, spring: Math.random() < 0.14 && kind !== 'fragile' };
        plats.push(p);

        if (Math.random() < 0.34) items.push({ x: x + pw / 2, y: y - 24, type: 'coin' });
        else if (alt > 12 && Math.random() < 0.08) items.push({ x: x + pw / 2, y: y - 28, type: Math.random() < 0.55 ? 'jet' : 'shield' });
        if (alt > 22 && Math.random() < 0.09) drones.push({ x: ab.l + 40 + Math.random() * (ab.w - 80), y: y - 48, dir: 1, spd: 95 });
      }

      G.onReset = () => {
        const ab = arenaBounds();
        G.lives = 1; px = W / 2; py = H - 180; vx = 0; vy = -760; camY = 0; maxH = 0;
        squash = 1; jetT = 0; shield = false;
        plats.length = 0; items.length = 0; drones.length = 0; trail.length = 0;
        // Güvenli başlangıç zemini
        plats.push({ x: ab.l + ab.w * 0.1, y: H - 120, w: ab.w * 0.8, h: 18, kind: 'solid', dir: 1, spd: 0, broken: false, spring: false });
        for (let y = H - 205; y > -H * 1.4; y -= 76) spawnPlatform(y);
        document.getElementById('uiAlt').textContent = '0 m';
      };
      G.onReset(); G.state = 'menu';

      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        const ab = arenaBounds();

        if (G.state === 'playing') {
          if (jetT > 0) { jetT -= dt; vy = -940; }
          else vy += 1550 * dt;

          // Yön kontrolü
          if (ptrX !== null) {
            vx += ((ptrX - px) * 7 - vx) * Math.min(1, dt * 12);
          } else {
            const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
            vx += (dir * 450 - vx) * Math.min(1, dt * 11);
          }
          px += vx * dt; py += vy * dt;
          // Yatay sarma (Poki Doodle Jump hissi!)
          if (px < ab.l - 18) px = ab.l + ab.w + 16;
          if (px > ab.l + ab.w + 18) px = ab.l - 16;
          squash += (1 - squash) * Math.min(1, dt * 12);

          // Kamera yukarı tırmanır
          if (py - camY < H * 0.42) {
            camY = py - H * 0.42;
            const altM = Math.max(0, Math.floor(-camY / 18));
            if (altM > maxH) {
              G.score += (altM - maxH) * 5; maxH = altM;
              document.getElementById('uiAlt').textContent = maxH + ' m';
              G.setHud();
            }
          }

          // Yeni platform üret & eskileri temizle
          let highestY = plats.reduce((m, p) => Math.min(m, p.y), camY);
          while (highestY > camY - 120) {
            highestY -= 72 + Math.random() * 24;
            spawnPlatform(highestY);
          }
          for (let i = plats.length - 1; i >= 0; i--) {
            const p = plats[i];
            if (p.kind === 'move') {
              p.x += p.dir * p.spd * dt;
              if (p.x < ab.l + 8) { p.x = ab.l + 8; p.dir = 1; }
              if (p.x + p.w > ab.l + ab.w - 8) { p.x = ab.l + ab.w - 8 - p.w; p.dir = -1; }
            }
            if (!p.broken && vy > 0 && px + 18 > p.x && px - 18 < p.x + p.w && py + 24 >= p.y && py + 24 <= p.y + 24) {
              if (p.kind === 'fragile') {
                p.broken = true; SFX.slide(); spawnSparks(p.x + p.w / 2, p.y - camY, '#94a3b8', 10);
              }
              if (p.spring) {
                vy = -1240; squash = 1.45; G.score += 100; SFX.powerup();
                spawnFloat(px, py - camY - 24, '🌀 SÜPER YAY! +100', '#fde047', 22);
              } else {
                vy = -780; squash = 0.72; SFX.jump();
              }
            }
            if (p.y - camY > H + 60) plats.splice(i, 1);
          }

          // Eşyalar & Güçlendirmeler
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            if (Math.hypot(it.x - px, it.y - py) < 34) {
              if (it.type === 'coin') { G.addCoins(2); G.score += 50; SFX.coin(G.runCoins); spawnSparks(it.x, it.y - camY, '#fbbf24', 10); }
              else if (it.type === 'jet') { jetT = 3.4; SFX.powerup(); screenFlash('#fb923c', 0.25); spawnFloat(px, py - camY - 30, '🚀 SÜPER JETPACK!', '#fb923c', 24); }
              else if (it.type === 'shield') { shield = true; SFX.powerup(); spawnFloat(px, py - camY - 30, '🛡️ KALKAN AKTİF!', '#38bdf8', 22); }
              G.setHud(); items.splice(i, 1); continue;
            }
            if (it.y - camY > H + 60) items.splice(i, 1);
          }

          // Dronlar (Üstünden ezebilirsin!)
          for (let i = drones.length - 1; i >= 0; i--) {
            const d = drones[i];
            d.x += d.dir * d.spd * dt;
            if (d.x < ab.l + 28) d.dir = 1;
            if (d.x > ab.l + ab.w - 28) d.dir = -1;
            if (Math.hypot(d.x - px, d.y - py) < 34) {
              if (vy > 0 && py < d.y) {
                // Mario-style üstünden ez!
                vy = -960; G.score += 180; G.addCoins(4); SFX.explode();
                spawnSparks(d.x, d.y - camY, '#f43f5e', 20);
                spawnFloat(d.x, d.y - camY - 20, '💥 DRON EZİLDİ! +180', '#fde047', 22);
                drones.splice(i, 1); G.setHud(); continue;
              } else if (jetT > 0 || shield) {
                if (jetT <= 0) shield = false;
                SFX.explode(); drones.splice(i, 1); continue;
              } else {
                G.lives = 0; G.shake = 14; SFX.hit(); screenFlash('#ef4444', 0.35);
                G.gameOver({ star2: 800, star3: 2400 });
              }
            }
            if (d.y - camY > H + 60) drones.splice(i, 1);
          }

          // Aşağı düşme kontrolü
          if (py - camY > H + 48) {
            G.lives = 0; G.gameOver({ star2: 800, star3: 2400 });
          }

          trail.push({ x: px, y: py, life: 0.25 });
          for (let i = trail.length - 1; i >= 0; i--) { trail[i].life -= dt; if (trail[i].life <= 0) trail.splice(i, 1); }

          const pws = [];
          if (jetT > 0) pws.push('🚀 Jetpack ' + Math.ceil(jetT) + 's');
          if (shield) pws.push('🛡️ Kalkan');
          G.setPowerups(pws);
        }

        // --- BİYOM GÖKYÜZÜ ARKA PLANI ---
        const skyT = Math.min(1, maxH / 260);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        if (skyT < 0.5) { bg.addColorStop(0, '#0f2952'); bg.addColorStop(1, '#1e4e79'); }
        else { bg.addColorStop(0, '#050714'); bg.addColorStop(1, '#261447'); }
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // Arena Kenar Parlaması
        ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(ab.l, 0, ab.w, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ab.l, 0); ctx.lineTo(ab.l, H); ctx.moveTo(ab.l + ab.w, 0); ctx.lineTo(ab.l + ab.w, H); ctx.stroke();

        // Platformlar
        for (const p of plats) {
          if (p.broken) continue;
          const sy = p.y - camY;
          const col = p.kind === 'move' ? '#38bdf8' : p.kind === 'fragile' ? '#cbd5e1' : '#34d399';
          ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillStyle = col;
          ctx.beginPath(); ctx.roundRect(p.x, sy, p.w, p.h, 8); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(p.x + 8, sy + 3, p.w - 16, 3);
          if (p.spring) {
            ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.roundRect(p.x + p.w / 2 - 14, sy - 9, 28, 10, 4); ctx.fill();
          }
        }

        // Eşyalar
        for (const it of items) {
          const sy = it.y - camY + Math.sin(now * 0.008 + it.x) * 4;
          ctx.fillStyle = it.type === 'coin' ? '#fbbf24' : '#38bdf8';
          ctx.beginPath(); ctx.arc(it.x, sy, it.type === 'coin' ? 11 : 16, 0, Math.PI * 2); ctx.fill();
          ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(it.type === 'coin' ? '🪙' : it.type === 'jet' ? '🚀' : '🛡️', it.x, sy + 1);
        }

        // Dronlar
        for (const d of drones) {
          const sy = d.y - camY;
          ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 14; ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.ellipse(d.x, sy, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(d.x, sy, 6, 0, Math.PI * 2); ctx.fill();
        }

        // İz
        const sk = G.activeSkin();
        for (const t of trail) {
          ctx.globalAlpha = t.life * 1.4; ctx.fillStyle = sk.color;
          ctx.beginPath(); ctx.arc(t.x, t.y - camY, 10 * t.life * 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Karakter (Squash & Stretch + Göz Takibi + Jetpack Alevi)
        const sy = py - camY;
        ctx.save(); ctx.translate(px, sy); ctx.scale(2 - squash, squash);
        if (jetT > 0) {
          ctx.fillStyle = '#fb923c';
          ctx.beginPath(); ctx.moveTo(-12, 18); ctx.lineTo(0, 48 + Math.random() * 14); ctx.lineTo(12, 18); ctx.fill();
        }
        ctx.shadowColor = sk.color; ctx.shadowBlur = 18;
        const cg = ctx.createLinearGradient(0, -24, 0, 24);
        cg.addColorStop(0, sk.color); cg.addColorStop(1, sk.color2 || '#1e293b');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.roundRect(-22, -24, 44, 46, 16); ctx.fill();
        ctx.shadowBlur = 0;
        // Gözler
        const look = Math.max(-5, Math.min(5, vx * 0.02));
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-8 + look, -5, 7, 0, Math.PI * 2); ctx.arc(8 + look, -5, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(-7 + look * 1.2, -5, 3.5, 0, Math.PI * 2); ctx.arc(9 + look * 1.2, -5, 3.5, 0, Math.PI * 2); ctx.fill();
        if (shield) {
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();

        renderFx(dt);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

module.exports = { buildSkyHopPro };
