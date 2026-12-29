/**
 * Poki-Sınıfı 3D Perspektif Stadyum Falso Penaltı Şampiyonası (Flick Goal / Penalty Shooters)
 * - Projektör ışıklı gece stadyumu, animasyonlu tribünler, perspektif çim şeritleri, dalgalanan kale ağı
 * - Doğrudan topun üzerinden kaydırarak falso (Magnus kıvrımı) vererek şut çekme + Klavye desteği
 * - Uçan kaleci animasyonu, 90'a altın hedefler (+250), rüzgar göstergesi, Turnuva Turları & 4 Pro Top
 */
const { buildPokiShell } = require("./poki-shell");

function buildSportsPro(meta) {
  const skins = [
    { name: "Klasik Pro", icon: "⚽", color: "#ffffff", color2: "#1e293b", price: 0 },
    { name: "Alev Topu", icon: "🔥", color: "#fb923c", color2: "#dc2626", price: 70 },
    { name: "Siber Neon", icon: "⚡", color: "#38bdf8", color2: "#7c3aed", price: 160 },
    { name: "Altın Kupa", icon: "🏆", color: "#fbbf24", color2: "#b45309", price: 280 }
  ];

  return buildPokiShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr || "Fare veya parmağınla toptan kaleye doğru kaydır (eğri çizerek FALSO ver!). Klavye: Sol/Sağ ile nişan al, Boşluk ile şut çek.",
    accent: meta.accent || "#34d399",
    accent2: "#fbbf24",
    bg1: "#071710",
    bg2: "#0f2e20",
    startLives: meta.startLives,
    speedMult: meta.speedMult,
    useThree: false,
    skins,
    hudExtraHtml: `<div class="pill"><span>🏆</span> <b id="uiRound">GRUP MAÇI</b></div><div class="pill"><span>💨</span> <b id="uiWind">0</b></div>`,
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button><button class="tbtn" id="tRight">▶</button></div><div class="tgroup"><button class="tbtn tbtn-wide" id="tShoot">⚽ ŞUT ÇEK</button></div>`,
    gameJs: `
      bindHold('tLeft', 'ArrowLeft');
      bindHold('tRight', 'ArrowRight');

      const ctx = canvas.getContext('2d');
      function resize() {
        canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      resize(); window.addEventListener('resize', resize);

      const ROUNDS = ['GRUP MAÇI', 'SON 16', 'ÇEYREK FİNAL', 'YARI FİNAL', 'ŞAMPİYONLUK FİNALİ'];
      let goals = 0, wind = 0, aimX = 0.5, aimY = 0.35;
      let keeper = { x: 0.5, targetX: 0.5, dive: 0, dir: 1, spd: 0.55 };
      let targetRing = { x: 0.16, y: 0.24, active: true };
      let ball = null, netRipple = 0, drag = null, crowdT = 0;

      function nextSetup() {
        const lvl = Math.min(ROUNDS.length - 1, Math.floor(goals / 3));
        document.getElementById('uiRound').textContent = ROUNDS[lvl];
        wind = lvl === 0 ? 0 : Math.round((Math.random() * 2 - 1) * (1 + lvl) * 10) / 10;
        document.getElementById('uiWind').textContent = (wind > 0 ? '→ ' : wind < 0 ? '← ' : '') + Math.abs(wind).toFixed(1);
        keeper.spd = 0.52 + lvl * 0.14;
        keeper.dive = 0;
        targetRing = { x: Math.random() < 0.5 ? 0.16 : 0.84, y: 0.22 + Math.random() * 0.24, active: true };
      }

      function fireShot(normTargetX, normTargetY, curveAmt) {
        if (G.state !== 'playing' || ball) return;
        SFX.jump();
        ball = {
          t: 0, dur: 0.58,
          sx: 0.5, sy: 0.84,
          tx: Math.max(0.05, Math.min(0.95, normTargetX + wind * 0.04)),
          ty: Math.max(0.08, Math.min(0.85, normTargetY)),
          curve: curveAmt || 0,
          rot: 0, done: false
        };
        // Kaleci hamlesi (hız & rastgelelik)
        const guess = Math.random() < 0.65 ? ball.tx + (Math.random() - 0.5) * 0.26 : Math.random();
        keeper.targetX = Math.max(0.14, Math.min(0.86, guess));
        keeper.dive = keeper.targetX > keeper.x ? 1 : -1;
      }

      // Doğrudan Fare/Parmak Flick-to-Shoot
      canvas.addEventListener('pointerdown', (e) => {
        if (G.state !== 'playing' || ball) return;
        drag = { sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, midX: e.clientX };
      });
      window.addEventListener('pointermove', (e) => {
        if (!drag) return;
        drag.cx = e.clientX; drag.cy = e.clientY;
        drag.midX = drag.midX * 0.7 + e.clientX * 0.3;
      });
      window.addEventListener('pointerup', () => {
        if (!drag) return;
        const dy = drag.sy - drag.cy;
        if (dy > 35) {
          const g = goalRect();
          const tx = (drag.cx - g.l) / g.w;
          const ty = Math.max(0.12, Math.min(0.82, 1 - dy / (H * 0.55)));
          const curve = Math.max(-0.22, Math.min(0.22, (drag.midX - (drag.sx + drag.cx) / 2) / 160));
          fireShot(tx, ty, curve);
        }
        drag = null;
      });

      window.addEventListener('keydown', (e) => {
        if (G.state === 'playing' && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
          fireShot(aimX, aimY, (Math.random() - 0.5) * 0.14);
        }
      });
      document.getElementById('tShoot')?.addEventListener('pointerdown', (e) => {
        e.preventDefault(); fireShot(aimX, aimY, (Math.random() - 0.5) * 0.14);
      });

      function goalRect() {
        const gw = Math.min(480, W * 0.82), gh = Math.min(205, H * 0.28);
        return { l: (W - gw) / 2, t: Math.max(108, H * 0.21), w: gw, h: gh };
      }

      G.onReset = () => {
        goals = 0; ball = null; aimX = 0.5; aimY = 0.32; keeper.x = 0.5; netRipple = 0;
        nextSetup();
      };

      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        crowdT += dt;
        if (netRipple > 0) netRipple = Math.max(0, netRipple - dt * 2.4);

        const g = goalRect();
        if (G.state === 'playing') {
          const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
          aimX = Math.max(0.08, Math.min(0.92, aimX + dir * 0.95 * dt));

          if (!ball) {
            keeper.x += keeper.dir * keeper.spd * dt;
            if (keeper.x > 0.82) { keeper.x = 0.82; keeper.dir = -1; }
            if (keeper.x < 0.18) { keeper.x = 0.18; keeper.dir = 1; }
          } else {
            ball.t += dt / ball.dur;
            ball.rot += dt * 16;
            keeper.x += (keeper.targetX - keeper.x) * Math.min(1, dt * 7.5);
            if (ball.t >= 1) {
              const bx = ball.tx, by = ball.ty;
              const hitKeeper = Math.abs(bx - keeper.x) < 0.13 && by > 0.22;
              const inGoal = bx > 0.04 && bx < 0.96 && by > 0.04 && by < 0.96;
              const screenX = g.l + bx * g.w, screenY = g.t + by * g.h;
              if (!inGoal || hitKeeper) {
                G.lives--; G.combo = 1; G.shake = 12; SFX.hit(); screenFlash('#ef4444', 0.32);
                spawnSparks(screenX, screenY, '#ef4444', 18);
                spawnFloat(screenX, screenY - 20, hitKeeper ? '🧤 KALECİ KURTARDI!' : '❌ DIŞARI!', '#f43f5e', 24);
                G.setHud();
                if (G.lives <= 0) G.gameOver({ star2: 800, star3: 2200 });
              } else {
                goals++; G.combo = Math.min(6, G.combo + 1); netRipple = 1;
                const hitTarget = targetRing.active && Math.hypot(bx - targetRing.x, by - targetRing.y) < 0.15;
                const topCorner = by < 0.35 && (bx < 0.24 || bx > 0.76);
                const pts = (hitTarget ? 300 : topCorner ? 200 : 120) * G.combo;
                G.score += pts; G.addCoins(hitTarget ? 8 : topCorner ? 5 : 3);
                SFX.goal(); screenFlash('#34d399', 0.28); G.shake = 7;
                spawnSparks(screenX, screenY, '#fde047', 28);
                spawnFloat(screenX, screenY - 16, (hitTarget ? "🎯 90'A TAM İSABET! +" : topCorner ? "⚡ 90'A GOL! +" : "⚽ GOOOL! +") + pts, '#fde047', 26);
                G.setHud();
                nextSetup();
              }
              ball = null;
            }
          }
        }

        // --- STADYUM ÇİZİMİ ---
        ctx.save();
        if (G.shake > 0) { ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake); G.shake *= 0.85; }
        // Gece gökyüzü + Projektör ışıkları
        const sky = ctx.createLinearGradient(0, 0, 0, g.t + g.h);
        sky.addColorStop(0, '#050b18'); sky.addColorStop(1, '#132a46');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, W, g.t + g.h);

        // 2 Stadyum projektör ışık huzmesi
        [W * 0.16, W * 0.84].forEach((lx) => {
          const lg = ctx.createRadialGradient(lx, 24, 6, lx, 24, W * 0.42);
          lg.addColorStop(0, 'rgba(254,249,195,0.42)'); lg.addColorStop(1, 'transparent');
          ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H * 0.6);
        });

        // Tribün & Animasyonlu Seyirci Noktaları
        ctx.fillStyle = '#0b1426'; ctx.fillRect(0, g.t - 34, W, g.h + 38);
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 38; col++) {
            const cx = (col + 0.5) * (W / 38);
            const cy = g.t - 22 + row * 18 + Math.sin(crowdT * 4 + col * 0.7 + row) * 2.5;
            ctx.fillStyle = (col + row) % 3 === 0 ? '#38bdf8' : (col + row) % 3 === 1 ? '#fbbf24' : '#f43f5e';
            ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;

        // Çim Saha + Perspektif Şeritleri
        const pitchY = g.t + g.h;
        for (let s = 0; s < 10; s++) {
          const y1 = pitchY + (H - pitchY) * (s / 10);
          const y2 = pitchY + (H - pitchY) * ((s + 1) / 10);
          ctx.fillStyle = s % 2 === 0 ? '#15803d' : '#166534';
          ctx.fillRect(0, y1, W, y2 - y1 + 1);
        }
        // Ceza sahası perspektif çizgileri
        ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, pitchY); ctx.lineTo(W, pitchY);
        ctx.moveTo(g.l - 40, pitchY); ctx.lineTo(g.l - 130, H);
        ctx.moveTo(g.l + g.w + 40, pitchY); ctx.lineTo(g.l + g.w + 130, H);
        ctx.stroke();

        // Kale Ağı (Dalgalanan mesh)
        ctx.fillStyle = 'rgba(15,23,42,0.32)'; ctx.fillRect(g.l, g.t, g.w, g.h);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.2;
        const rip = Math.sin(now * 0.03) * netRipple * 9;
        for (let i = 1; i < 16; i++) {
          const x = g.l + (g.w / 16) * i;
          ctx.beginPath(); ctx.moveTo(x, g.t); ctx.quadraticCurveTo(x + rip, g.t + g.h * 0.5, x, g.t + g.h); ctx.stroke();
        }
        for (let j = 1; j < 7; j++) {
          const y = g.t + (g.h / 7) * j;
          ctx.beginPath(); ctx.moveTo(g.l, y); ctx.quadraticCurveTo(g.l + g.w * 0.5, y + rip, g.l + g.w, y); ctx.stroke();
        }

        // Altın 90'a Hedef Halkası
        if (targetRing.active) {
          const tx = g.l + targetRing.x * g.w, ty = g.t + targetRing.y * g.h;
          const pulse = 1 + Math.sin(now * 0.008) * 0.1;
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(tx, ty, 22 * pulse, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(251,191,36,0.24)'; ctx.fill();
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(tx, ty, 6, 0, Math.PI * 2); ctx.fill();
        }

        // Kale Direkleri (3D gölgeli beyaz)
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(g.l, g.t + g.h); ctx.lineTo(g.l, g.t); ctx.lineTo(g.l + g.w, g.t); ctx.lineTo(g.l + g.w, g.t + g.h); ctx.stroke();

        // Kaleci (Animasyonlu Uçuş)
        const kx = g.l + keeper.x * g.w, ky = g.t + g.h - 46;
        ctx.save(); ctx.translate(kx, ky);
        ctx.rotate(ball ? keeper.dive * 0.55 : Math.sin(now * 0.008) * 0.06);
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.roundRect(-20, -24, 40, 46, 10); ctx.fill();
        ctx.fillStyle = '#fde0c4'; ctx.beginPath(); ctx.arc(0, -34, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#22d3ee'; // Eldivenler
        ctx.beginPath(); ctx.arc(-32, -8, 10, 0, Math.PI * 2); ctx.arc(32, -8, 10, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Klavye Nişangahı veya Sürükleme Yörüngesi
        if (!ball && G.state === 'playing') {
          if (drag) {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]);
            ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.84); ctx.quadraticCurveTo(drag.midX, (H * 0.84 + drag.cy) * 0.5, drag.cx, drag.cy); ctx.stroke();
            ctx.setLineDash([]);
          } else {
            const ax = g.l + aimX * g.w, ay = g.t + aimY * g.h;
            ctx.strokeStyle = ACCENT; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(ax, ay, 16, 0, Math.PI * 2); ctx.stroke();
          }
        }

        // Top (3D Perspektif + Gölge + Falso Kıvrımı)
        const sk = G.activeSkin();
        let bx = W * 0.5, by = H * 0.84, bScale = 1, shadowY = H * 0.84 + 24;
        if (ball) {
          const t = Math.min(1, ball.t);
          const ease = 1 - Math.pow(1 - t, 1.8);
          const tx = g.l + ball.tx * g.w, ty = g.t + ball.ty * g.h;
          const arcLift = Math.sin(t * Math.PI) * 95;
          const curveOff = Math.sin(t * Math.PI) * ball.curve * g.w;
          bx = W * 0.5 + (tx - W * 0.5) * ease + curveOff;
          by = H * 0.84 + (ty - H * 0.84) * ease - arcLift;
          shadowY = H * 0.84 + (g.t + g.h - H * 0.84) * ease;
          bScale = 1 - 0.52 * ease;
        }
        // Zemin gölgesi
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath(); ctx.ellipse(bx, shadowY, 24 * bScale, 9 * bScale, 0, 0, Math.PI * 2); ctx.fill();
        // Top gövdesi
        ctx.save(); ctx.translate(bx, by); ctx.scale(bScale, bScale); ctx.rotate(ball ? ball.rot : 0);
        const bg3 = ctx.createRadialGradient(-8, -8, 3, 0, 0, 26);
        bg3.addColorStop(0, '#ffffff'); bg3.addColorStop(0.65, sk.color); bg3.addColorStop(1, sk.color2 || '#1e293b');
        ctx.fillStyle = bg3; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(15,23,42,0.55)'; ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.stroke();
        }
        ctx.restore();

        ctx.restore();
        renderFx(dt);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

module.exports = { buildSportsPro };
