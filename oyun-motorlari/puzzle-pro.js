/**
 * Poki-Sınıfı HD Kristal Eşleştirme & Yıldırım Kombo Motoru (Jewel Blast / Match-3 Pro)
 * - 8x8 parlak fasetli 6 farklı kristal şekli, akıcı yerçekimi düşüş & zıplama animasyonu
 * - 4'lü Eşleşme → ⚡ Yıldırım Kristali (tüm satır/sütunu patlatır)
 * - 5'li Eşleşme → 🌈 Gökkuşağı Bombası (o renkteki tüm taşları lazerle yok eder)
 * - Zincirleme Kombolar, Seviye Hedefi + Hamle Sayacı + İpucu Parlaması + 4 Masa Teması
 */
const { buildPokiShell } = require("./poki-shell");

function buildPuzzlePro(meta) {
  const skins = [
    { name: "Kristal Saray", icon: "💎", color: "#38bdf8", color2: "#1e1b4b", price: 0 },
    { name: "Okyanus Mercan", icon: "🌊", color: "#14b8a6", color2: "#0f2c3f", price: 70 },
    { name: "Siber Neon", icon: "⚡", color: "#a855f7", color2: "#1a0b2e", price: 150 },
    { name: "Altın Hazine", icon: "👑", color: "#fbbf24", color2: "#3b1d0a", price: 260 }
  ];

  return buildPokiShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr || "Fare veya parmağınla yan yana iki kristali kaydırıp en az 3 aynı rengi eşleştir! 4'lü = ⚡ Yıldırım, 5'li = 🌈 Gökkuşağı Bombası!",
    accent: meta.accent || "#a855f7",
    accent2: "#38bdf8",
    bg1: "#0c0a24",
    bg2: "#22164c",
    useThree: false,
    skins,
    hudExtraHtml: `<div class="pill"><span>🎯</span> <b id="uiLvl">SEVİYE 1</b></div><div class="pill"><span>✋</span> <b id="uiMoves">18</b></div>`,
    controlsHtml: ``,
    gameJs: `
      const ctx = canvas.getContext('2d');
      function resize() {
        canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      resize(); window.addEventListener('resize', resize);

      const N = 8;
      const GEMS = [
        { col: '#f43f5e', hi: '#fda4af', shape: 'diamond' },
        { col: '#38bdf8', hi: '#bae6fd', shape: 'hex' },
        { col: '#22c55e', hi: '#bbf7d0', shape: 'circle' },
        { col: '#fbbf24', hi: '#fef08a', shape: 'star' },
        { col: '#a855f7', hi: '#e9d5ff', shape: 'tri' },
        { col: '#fb923c', hi: '#fed7aa', shape: 'square' }
      ];

      let board = [], sel = null, dragStart = null, busy = false;
      let level = 1, moves = 18, goalScore = 900, idleT = 0, hintPair = null;
      const beams = [];

      function boardBox() {
        const size = Math.min(W - 28, H - 150, 500);
        const cell = size / N;
        return { x: (W - size) / 2, y: Math.max(76, (H - size) / 2 + 16), size, cell };
      }

      function makeGem(type, r, c, special) {
        return { type, special: special || null, x: c, y: r - 1.5, scale: 1 };
      }

      function initBoard() {
        board = Array.from({ length: N }, (_, r) =>
          Array.from({ length: N }, (_, c) => {
            let t;
            do { t = Math.floor(Math.random() * GEMS.length); }
            while ((c >= 2 && board[r]?.[c - 1]?.type === t && board[r]?.[c - 2]?.type === t) ||
                   (r >= 2 && board[r - 1]?.[c]?.type === t && board[r - 2]?.[c]?.type === t));
            return makeGem(t, r, c, null);
          })
        );
        board.forEach((row, r) => row.forEach((g, c) => { g.x = c; g.y = r; }));
        hintPair = findHint();
      }

      function findMatches() {
        const groups = [];
        // Yatay
        for (let r = 0; r < N; r++) {
          let c = 0;
          while (c < N) {
            const t = board[r][c]?.type;
            let k = c + 1;
            while (k < N && board[r][k]?.type === t) k++;
            if (t != null && k - c >= 3) {
              const cells = []; for (let x = c; x < k; x++) cells.push([r, x]);
              groups.push({ cells, dir: 'h' });
            }
            c = k;
          }
        }
        // Dikey
        for (let c = 0; c < N; c++) {
          let r = 0;
          while (r < N) {
            const t = board[r][c]?.type;
            let k = r + 1;
            while (k < N && board[k][c]?.type === t) k++;
            if (t != null && k - r >= 3) {
              const cells = []; for (let y = r; y < k; y++) cells.push([y, c]);
              groups.push({ cells, dir: 'v' });
            }
            r = k;
          }
        }
        return groups;
      }

      function findHint() {
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            for (const [dr, dc] of [[0, 1], [1, 0]]) {
              const nr = r + dr, nc = c + dc;
              if (nr >= N || nc >= N) continue;
              const tmp = board[r][c]; board[r][c] = board[nr][nc]; board[nr][nc] = tmp;
              const ok = findMatches().length > 0;
              board[nr][nc] = board[r][c]; board[r][c] = tmp;
              if (ok) return [[r, c], [nr, nc]];
            }
          }
        }
        return null;
      }

      async function resolveMatches(chain) {
        const groups = findMatches();
        if (!groups.length) {
          busy = false; G.combo = 1; G.setHud();
          if (G.score >= goalScore) {
            level++; moves += 14; goalScore = Math.floor(G.score + 900 + level * 420);
            SFX.goal(); screenFlash('#34d399', 0.3);
            spawnFloat(W / 2, H * 0.4, '🎉 SEVİYE ' + level + ' AÇILDI! +14 HAMLE', '#4ade80', 24);
            document.getElementById('uiLvl').textContent = 'SEVİYE ' + level;
            document.getElementById('uiMoves').textContent = moves;
          } else if (moves <= 0) {
            G.gameOver({ star2: 1400, star3: 3200 });
          } else {
            hintPair = findHint();
            if (!hintPair) { initBoard(); spawnFloat(W / 2, H * 0.45, '🔀 TAHTA KARIŞTIRILDI!', '#38bdf8', 22); }
          }
          return;
        }

        const b = boardBox();
        const toClear = new Set();
        const spawnSpecial = [];
        for (const gr of groups) {
          gr.cells.forEach(([r, c]) => toClear.add(r + ',' + c));
          if (gr.cells.length >= 5) {
            const [r, c] = gr.cells[Math.floor(gr.cells.length / 2)];
            spawnSpecial.push({ r, c, type: board[r][c].type, special: 'bomb' });
          } else if (gr.cells.length === 4) {
            const [r, c] = gr.cells[1];
            spawnSpecial.push({ r, c, type: board[r][c].type, special: 'bolt' });
          }
        }

        // Özel kristalleri tetikle
        const extra = [];
        toClear.forEach((key) => {
          const [r, c] = key.split(',').map(Number);
          const g = board[r][c];
          if (g && g.special === 'bolt') {
            beams.push({ y: b.y + (r + 0.5) * b.cell, x: b.x, w: b.size, h: 12, life: 0.32, col: '#fde047' });
            for (let k = 0; k < N; k++) extra.push(r + ',' + k);
            SFX.laser();
          } else if (g && g.special === 'bomb') {
            for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) if (board[rr][cc]?.type === g.type) extra.push(rr + ',' + cc);
            SFX.explode(); screenFlash('#a855f7', 0.25);
          }
        });
        extra.forEach((k) => toClear.add(k));

        G.combo = Math.min(8, chain);
        const pts = toClear.size * 35 * G.combo;
        G.score += pts; G.addCoins(Math.max(1, Math.floor(toClear.size / 2)));
        SFX.coin(chain); G.shake = Math.min(10, chain * 2.5);

        let sumX = 0, sumY = 0;
        toClear.forEach((key) => {
          const [r, c] = key.split(',').map(Number);
          const g = board[r][c];
          const gx = b.x + (c + 0.5) * b.cell, gy = b.y + (r + 0.5) * b.cell;
          sumX += gx; sumY += gy;
          if (g) spawnSparks(gx, gy, GEMS[g.type].col, 7);
          board[r][c] = null;
        });
        for (const sp of spawnSpecial) {
          board[sp.r][sp.c] = makeGem(sp.type, sp.r, sp.c, sp.special);
          board[sp.r][sp.c].x = sp.c; board[sp.r][sp.c].y = sp.r;
        }

        const cx = sumX / toClear.size, cy = sumY / toClear.size;
        const lbl = chain >= 4 ? '🔥 EFSANE x' + chain + ' +' + pts : chain >= 2 ? '⚡ KOMBO x' + chain + ' +' + pts : '+' + pts;
        spawnFloat(cx, cy, lbl, chain >= 2 ? '#fde047' : '#ffffff', chain >= 2 ? 24 : 18);
        G.setHud();

        // Yerçekimi ile yeni kristalleri indir
        for (let c = 0; c < N; c++) {
          let writeR = N - 1;
          for (let r = N - 1; r >= 0; r--) {
            if (board[r][c]) {
              if (writeR !== r) { board[writeR][c] = board[r][c]; board[r][c] = null; }
              writeR--;
            }
          }
          for (let r = writeR; r >= 0; r--) {
            const g = makeGem(Math.floor(Math.random() * GEMS.length), r, c, null);
            g.y = r - (writeR + 1.5); g.x = c;
            board[r][c] = g;
          }
        }
        setTimeout(() => resolveMatches(chain + 1), 240);
      }

      function trySwap(r1, c1, r2, c2) {
        if (busy || G.state !== 'playing') return;
        if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) return;
        if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
        busy = true; idleT = 0; sel = null;
        const g1 = board[r1][c1], g2 = board[r2][c2];

        // Gökkuşağı Bombası doğrudan takas edilirse o rengi komple patlat!
        if (g1.special === 'bomb' || g2.special === 'bomb') {
          const targetType = g1.special === 'bomb' ? g2.type : g1.type;
          moves--; document.getElementById('uiMoves').textContent = moves;
          const b = boardBox();
          let count = 0;
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
            if (board[r][c] && (board[r][c].type === targetType || (r === r1 && c === c1) || (r === r2 && c === c2))) {
              spawnSparks(b.x + (c + 0.5) * b.cell, b.y + (r + 0.5) * b.cell, GEMS[targetType].col, 9);
              board[r][c] = null; count++;
            }
          }
          G.score += count * 55; G.addCoins(count); SFX.goal(); screenFlash('#a855f7', 0.35);
          spawnFloat(W / 2, H * 0.45, '🌈 SÜPER PATLAMA! +' + (count * 55), '#fde047', 28);
          for (let c = 0; c < N; c++) {
            let wr = N - 1;
            for (let r = N - 1; r >= 0; r--) if (board[r][c]) { if (wr !== r) { board[wr][c] = board[r][c]; board[r][c] = null; } wr--; }
            for (let r = wr; r >= 0; r--) { const ng = makeGem(Math.floor(Math.random() * GEMS.length), r, c); ng.y = r - 3; board[r][c] = ng; }
          }
          G.setHud();
          setTimeout(() => resolveMatches(2), 260);
          return;
        }

        board[r1][c1] = g2; board[r2][c2] = g1;
        if (findMatches().length > 0) {
          moves--; document.getElementById('uiMoves').textContent = moves;
          SFX.click();
          setTimeout(() => resolveMatches(1), 160);
        } else {
          SFX.hit();
          setTimeout(() => { board[r1][c1] = g1; board[r2][c2] = g2; busy = false; }, 170);
        }
      }

      function cellAt(px, py) {
        const b = boardBox();
        const c = Math.floor((px - b.x) / b.cell), r = Math.floor((py - b.y) / b.cell);
        return (r >= 0 && r < N && c >= 0 && c < N) ? { r, c } : null;
      }

      canvas.addEventListener('pointerdown', (e) => {
        if (G.state !== 'playing' || busy) return;
        const hit = cellAt(e.clientX, e.clientY);
        if (!hit) return;
        dragStart = { r: hit.r, c: hit.c, x: e.clientX, y: e.clientY };
        if (sel && Math.abs(sel.r - hit.r) + Math.abs(sel.c - hit.c) === 1) {
          trySwap(sel.r, sel.c, hit.r, hit.c); dragStart = null;
        } else { sel = hit; SFX.click(); }
      });
      window.addEventListener('pointermove', (e) => {
        if (!dragStart || busy) return;
        const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
        if (Math.hypot(dx, dy) > 22) {
          const dr = Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 1 : -1) : 0;
          const dc = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : -1) : 0;
          const s = dragStart; dragStart = null;
          trySwap(s.r, s.c, s.r + dr, s.c + dc);
        }
      });
      window.addEventListener('pointerup', () => { dragStart = null; });

      function drawGem(cx, cy, r, gem, pulse) {
        const spec = GEMS[gem.type];
        ctx.save(); ctx.translate(cx, cy); ctx.scale(pulse, pulse);
        ctx.shadowColor = spec.col; ctx.shadowBlur = gem.special ? 20 : 10;
        const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r * 1.15);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.28, spec.hi); gr.addColorStop(0.75, spec.col); gr.addColorStop(1, '#0f172a');
        ctx.fillStyle = gr;

        ctx.beginPath();
        if (spec.shape === 'diamond') {
          ctx.moveTo(0, -r); ctx.lineTo(r * 0.9, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.9, 0); ctx.closePath();
        } else if (spec.shape === 'hex') {
          for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath();
        } else if (spec.shape === 'tri') {
          ctx.moveTo(0, -r); ctx.lineTo(r * 0.95, r * 0.85); ctx.lineTo(-r * 0.95, r * 0.85); ctx.closePath();
        } else if (spec.shape === 'star') {
          for (let i = 0; i < 10; i++) { const rad = i % 2 === 0 ? r : r * 0.5; const a = i * Math.PI / 5 - Math.PI / 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); } ctx.closePath();
        } else if (spec.shape === 'square') {
          ctx.roundRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64, r * 0.32);
        } else {
          ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
        }
        ctx.fill(); ctx.shadowBlur = 0;

        // İç parlama yansıması
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.ellipse(-r * 0.25, -r * 0.28, r * 0.26, r * 0.14, -0.5, 0, Math.PI * 2); ctx.fill();

        if (gem.special) {
          ctx.font = 'bold ' + Math.round(r * 1.05) + 'px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(gem.special === 'bomb' ? '🌈' : '⚡', 0, 1);
        }
        ctx.restore();
      }

      G.onReset = () => {
        level = 1; moves = 18; goalScore = 900; busy = false; sel = null; idleT = 0;
        document.getElementById('uiLvl').textContent = 'SEVİYE 1';
        document.getElementById('uiMoves').textContent = '18';
        initBoard();
      };
      initBoard();

      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        if (G.state === 'playing' && !busy) idleT += dt;

        const sk = G.activeSkin();
        const b = boardBox();

        ctx.save();
        if (G.shake > 0) { ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake); G.shake *= 0.85; }
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, sk.color2 || BG1); bg.addColorStop(1, '#070a18');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // Tahta Çerçevesi (Cam/Neon)
        ctx.fillStyle = 'rgba(10,16,34,0.78)';
        ctx.strokeStyle = sk.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(b.x - 10, b.y - 10, b.size + 20, b.size + 20, 20); ctx.fill(); ctx.stroke();

        // Hücre Dama Deseni
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)';
          ctx.fillRect(b.x + c * b.cell, b.y + r * b.cell, b.cell, b.cell);
        }

        // Kristaller (yumuşak animasyonlu konum)
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          const g = board[r][c]; if (!g) continue;
          g.x += (c - g.x) * Math.min(1, dt * 16);
          g.y += (r - g.y) * Math.min(1, dt * 14);
          const isSel = sel && sel.r === r && sel.c === c;
          const isHint = idleT > 3.5 && hintPair && hintPair.some(([hr, hc]) => hr === r && hc === c);
          const pulse = isSel ? 1.15 : isHint ? 1 + Math.sin(now * 0.012) * 0.12 : 1;
          const cx = b.x + (g.x + 0.5) * b.cell, cy = b.y + (g.y + 0.5) * b.cell;
          if (isSel) {
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(b.x + c * b.cell + 3, b.y + r * b.cell + 3, b.cell - 6, b.cell - 6, 10); ctx.stroke();
          }
          drawGem(cx, cy, b.cell * 0.39, g, pulse);
        }

        // Yıldırım Işınları
        for (let i = beams.length - 1; i >= 0; i--) {
          const bm = beams[i]; bm.life -= dt;
          if (bm.life <= 0) { beams.splice(i, 1); continue; }
          ctx.fillStyle = bm.col; ctx.globalAlpha = bm.life * 3;
          ctx.fillRect(bm.x, bm.y - bm.h / 2, bm.w, bm.h); ctx.globalAlpha = 1;
        }

        // Hedef İlerleme Çubuğu (Tahta üstü)
        const prog = Math.min(1, G.score / Math.max(1, goalScore));
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.roundRect(b.x, b.y - 24, b.size, 8, 4); ctx.fill();
        ctx.fillStyle = sk.color; ctx.beginPath(); ctx.roundRect(b.x, b.y - 24, b.size * prog, 8, 4); ctx.fill();

        ctx.restore();
        renderFx(dt);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

module.exports = { buildPuzzlePro };
