/**
 * Poki-Sınıfı 3D Three.js 3-Şeritli Parkur & Sonsuz Koşu Motoru (Subway Surfers / Temple Run 3D)
 * - Gerçek 3D WebGL, gölgeler, eklemli koşan/zıplayan/kayan 3D karakter
 * - 3D Metro Trenleri, Alçak Bariyerler (Zıpla ↑), Yüksek Neon Kapılar (Kay ↓), 3D Zıplama Rampaları
 * - Mıknatıs, Enerji Kalkanı, Uçan Jetpack + 4 açılabilir 3D koşucu kostümü
 */
const { buildPokiShell } = require("./poki-shell");

function buildActionRunner3D(meta) {
  const theme = meta.theme || "cyber-roof";
  const palette = theme === "canyon"
    ? { sky: 0x3b1f2b, fog: 0x522a27, acc: "#fbbf24", acc2: "#f97316", ground: 0x7c3f26, side: 0x9a3412, bg1: "#2a1215", bg2: "#522a27" }
    : { sky: 0x091128, fog: 0x132043, acc: "#34d399", acc2: "#38bdf8", ground: 0x1e293b, side: 0x0f172a, bg1: "#091128", bg2: "#172554" };

  const skins = [
    { name: "Neon Koşucu", icon: "🏃", color: "#34d399", color2: "#059669", hex: 0x34d399, price: 0 },
    { name: "Gölge Ninja", icon: "🥷", color: "#f43f5e", color2: "#881337", hex: 0xf43f5e, price: 80 },
    { name: "Siber Robot", icon: "🤖", color: "#38bdf8", color2: "#1d4ed8", hex: 0x38bdf8, price: 180 },
    { name: "Altın Şampiyon", icon: "👑", color: "#fbbf24", color2: "#b45309", hex: 0xfbbf24, price: 320 }
  ];

  return buildPokiShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr || "Bilgisayar: A/D veya Sol/Sağ ile şerit değiştir, W/Yukarı/Boşluk ile ZIPLA, S/Aşağı ile KAY. Mobil: Parmağınla 4 yöne kaydır veya butonlara bas.",
    accent: palette.acc,
    accent2: palette.acc2,
    bg1: palette.bg1,
    bg2: palette.bg2,
    startLives: meta.startLives,
    speedMult: meta.speedMult,
    useThree: true,
    skins,
    hudExtraHtml: `<div class="pill"><span>🏃</span> <b id="uiDist">0 m</b></div>`,
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button><button class="tbtn" id="tRight">▶</button></div><div class="tgroup"><button class="tbtn" id="tDown">⬇️</button><button class="tbtn" id="tUp">⬆️</button></div>`,
    gameJs: `
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(${palette.sky});
      scene.fog = new THREE.FogExp2(${palette.fog}, 0.013);

      const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 200);
      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      });

      scene.add(new THREE.HemisphereLight(0xcffafe, 0x1e293b, 0.9));
      const sun = new THREE.DirectionalLight(0xfff7ed, 1.4);
      sun.position.set(16, 30, 14); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
      sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -35;
      scene.add(sun);

      // Prosedürel 3 Şeritli Parkur Dokusu
      function makeTrackTex() {
        const c = document.createElement('canvas'); c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = '#1e293b'; g.fillRect(0, 0, 512, 512);
        [85, 256, 427].forEach((cx) => {
          g.fillStyle = '#0f172a'; g.fillRect(cx - 56, 0, 112, 512);
          g.fillStyle = '#475569'; g.fillRect(cx - 38, 0, 6, 512); g.fillRect(cx + 32, 0, 6, 512);
          g.fillStyle = '#334155';
          for (let y = 0; y < 512; y += 32) g.fillRect(cx - 48, y, 96, 8);
        });
        g.fillStyle = ACCENT; g.fillRect(4, 0, 8, 512); g.fillRect(500, 0, 8, 512);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 20);
        return tex;
      }

      const trackTex = makeTrackTex();
      const LANES = [-3.1, 0, 3.1];
      const track = new THREE.Mesh(
        new THREE.PlaneGeometry(10.6, 220),
        new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.78 })
      );
      track.rotation.x = -Math.PI / 2; track.position.z = -90; track.receiveShadow = true;
      scene.add(track);

      // Yan Binalar & Işıklı Direkler
      const props = [];
      const towerMat = new THREE.MeshStandardMaterial({ color: ${palette.side}, roughness: 0.7, metalness: 0.2 });
      const glowMat = new THREE.MeshBasicMaterial({ color: ${palette.acc.replace("#", "0x")} });
      for (let i = 0; i < 20; i++) {
        const z = -i * 11;
        [-1, 1].forEach((s) => {
          const h = 7 + Math.random() * 16;
          const b = new THREE.Mesh(new THREE.BoxGeometry(5, h, 7), towerMat);
          b.position.set(s * 9.5, h / 2, z); scene.add(b); props.push(b);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.25, h * 0.85, 0.25), glowMat);
          strip.position.set(s * 6.9, h * 0.45, z); scene.add(strip); props.push(strip);
        });
      }

      // --- EKLEMLİ 3D KOŞUCU KARAKTER ---
      const runner = new THREE.Group();
      const suitMat = new THREE.MeshStandardMaterial({ color: G.activeSkin().hex || 0x34d399, roughness: 0.35, metalness: 0.25 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde0c4, roughness: 0.6 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
      const visorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.45), suitMat);
      torso.position.y = 1.35; torso.castShadow = true; runner.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), skinMat);
      head.position.y = 2.15; head.castShadow = true; runner.add(head);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.22), visorMat);
      visor.position.set(0, 2.18, -0.24); runner.add(visor);
      const jetpack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.28), darkMat);
      jetpack.position.set(0, 1.38, 0.32); runner.add(jetpack);
      const jetFlame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.1, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      jetFlame.rotation.x = Math.PI; jetFlame.position.set(0, 0.6, 0.35); jetFlame.visible = false; runner.add(jetFlame);

      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), suitMat);
      armL.position.set(-0.52, 1.35, 0); runner.add(armL);
      const armR = armL.clone(); armR.position.x = 0.52; runner.add(armR);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.82, 0.26), darkMat);
      legL.position.set(-0.22, 0.46, 0); legL.castShadow = true; runner.add(legL);
      const legR = legL.clone(); legR.position.x = 0.22; runner.add(legR);

      const shieldBall = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, wireframe: true })
      );
      shieldBall.position.y = 1.25; shieldBall.visible = false; runner.add(shieldBall);
      scene.add(runner);

      G.onSkinChange = (sk) => { suitMat.color.setHex(sk.hex || 0x34d399); };

      // --- DURUM & HAREKET ---
      let laneIdx = 1, curX = 0, py = 0, vy = 0, slideT = 0, speed = 28, dist = 0;
      let jetT = 0, magnetT = 0, shieldHits = 0, invuln = 0, spawnT = 0, coinT = 0, pwT = 9, stride = 0;
      const obstacles = [], coins = [], powerups = [];

      function moveLeft() { if (G.state === 'playing' && laneIdx > 0) { laneIdx--; SFX.click(); } }
      function moveRight() { if (G.state === 'playing' && laneIdx < 2) { laneIdx++; SFX.click(); } }
      function doJump() {
        if (G.state !== 'playing' || jetT > 0) return;
        if (py <= 0.08) { vy = 16.8; slideT = 0; SFX.jump(); }
      }
      function doSlide() {
        if (G.state !== 'playing' || jetT > 0) return;
        if (py > 0.2) vy = -24;
        slideT = 0.65; SFX.slide();
      }

      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveLeft();
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveRight();
        else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') doJump();
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') doSlide();
      });
      document.getElementById('tLeft')?.addEventListener('pointerdown', (e) => { e.preventDefault(); moveLeft(); });
      document.getElementById('tRight')?.addEventListener('pointerdown', (e) => { e.preventDefault(); moveRight(); });
      document.getElementById('tUp')?.addEventListener('pointerdown', (e) => { e.preventDefault(); doJump(); });
      document.getElementById('tDown')?.addEventListener('pointerdown', (e) => { e.preventDefault(); doSlide(); });
      swipeHandlers = { left: moveLeft, right: moveRight, up: doJump, down: doSlide };

      const coinGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 14);
      const coinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2, emissive: 0x78350f, emissiveIntensity: 0.35 });

      function clearAll() {
        obstacles.forEach((o) => scene.remove(o.mesh)); obstacles.length = 0;
        coins.forEach((c) => scene.remove(c.mesh)); coins.length = 0;
        powerups.forEach((p) => scene.remove(p.mesh)); powerups.length = 0;
      }

      G.onReset = () => {
        clearAll();
        laneIdx = 1; curX = 0; py = 0; vy = 0; slideT = 0; speed = 28; dist = 0;
        jetT = 0; magnetT = 0; shieldHits = 0; invuln = 0; spawnT = 0.8; coinT = 0.5; pwT = 9;
        runner.position.set(0, 0, 0); runner.scale.set(1, 1, 1);
        suitMat.color.setHex(G.activeSkin().hex || 0x34d399);
      };

      function spawnObstacle() {
        const lane = Math.floor(Math.random() * 3);
        const r = Math.random();
        const g = new THREE.Group();
        let kind = 'low', len = 1.4;
        if (r < 0.34) {
          // Alçak Bariyer (Zıpla!)
          kind = 'low';
          const bar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 0.65), new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 }));
          bar.position.y = 0.55; bar.castShadow = true; g.add(bar);
          const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.7), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          top.position.y = 1.05; g.add(top);
        } else if (r < 0.62) {
          // Yüksek Kapı (Kay!)
          kind = 'high';
          const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.25, 0.7), new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35 }));
          top.position.y = 2.05; top.castShadow = true; g.add(top);
          [-1.15, 1.15].forEach((px2) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 0.3), darkMat);
            p.position.set(px2, 1.35, 0); g.add(p);
          });
        } else if (r < 0.88) {
          // 3D Metro Treni (Kaç!)
          kind = 'train'; len = 10.5;
          const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.8, 10.5), new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.45, roughness: 0.35 }));
          body.position.y = 1.45; body.castShadow = true; g.add(body);
          const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 0.12), new THREE.MeshBasicMaterial({ color: 0x93c5fd }));
          win.position.set(0, 1.9, 5.26); g.add(win);
          [-0.7, 0.7].forEach((hx) => {
            const hl = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
            hl.position.set(hx, 0.9, 5.28); g.add(hl);
          });
        } else {
          // 3D Zıplama Rampası
          kind = 'ramp'; len = 3.2;
          const rm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.3, 3.2), new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x065f46, emissiveIntensity: 0.5 }));
          rm.rotation.x = 0.28; rm.position.y = 0.45; g.add(rm);
        }
        g.position.set(LANES[lane], 0, -125);
        scene.add(g);
        obstacles.push({ mesh: g, lane, kind, len, hit: false });
      }

      let menuT = 0, last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;

        if (G.state === 'menu') {
          menuT += dt;
          trackTex.offset.y += dt * 1.1;
          stride += dt * 10;
          legL.rotation.x = Math.sin(stride) * 0.7; legR.rotation.x = -Math.sin(stride) * 0.7;
          armL.rotation.x = -Math.sin(stride) * 0.6; armR.rotation.x = Math.sin(stride) * 0.6;
          camera.position.set(Math.sin(menuT * 0.5) * 5.2, 3.2, 6.2);
          camera.lookAt(0, 1.4, -2);
          renderer.render(scene, camera); renderFx(dt);
          requestAnimationFrame(loop); return;
        }

        if (G.state === 'playing') {
          speed = Math.min(54, speed + dt * 0.65);
          const curSpd = (jetT > 0 ? speed * 1.5 : speed) * SPEED_MULT;
          dist += curSpd * dt;
          G.score += dt * (jetT > 0 ? 55 : 24) * G.combo;
          if (invuln > 0) invuln -= dt;
          if (magnetT > 0) magnetT -= dt;
          if (jetT > 0) jetT -= dt;
          if (slideT > 0) slideT -= dt;

          // Karakter hareketi
          const targetX = LANES[laneIdx];
          curX += (targetX - curX) * Math.min(1, dt * 15);
          if (jetT > 0) {
            py += (5.2 - py) * Math.min(1, dt * 6);
            vy = 0;
          } else {
            vy -= 42 * dt;
            py = Math.max(0, py + vy * dt);
            if (py === 0) vy = 0;
          }
          runner.position.set(curX, py, 0);
          runner.rotation.z = -(targetX - curX) * 0.14;
          runner.scale.y = slideT > 0 ? 0.52 : 1;
          runner.visible = invuln <= 0 || Math.floor(now / 70) % 2 === 0;
          jetFlame.visible = jetT > 0;
          if (jetT > 0) jetFlame.scale.set(1, 0.8 + Math.random() * 0.6, 1);
          shieldBall.visible = shieldHits > 0;
          if (shieldHits > 0) shieldBall.rotation.y += dt * 3;

          stride += dt * curSpd * 0.48;
          const runAmp = py > 0.2 ? 0.25 : 0.85;
          legL.rotation.x = Math.sin(stride) * runAmp; legR.rotation.x = -Math.sin(stride) * runAmp;
          armL.rotation.x = -Math.sin(stride) * runAmp; armR.rotation.x = Math.sin(stride) * runAmp;

          // Kamera takibi
          const sx = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 0.05 : 0;
          G.shake *= 0.85;
          camera.position.set(curX * 0.55 + sx, 4.4 + py * 0.55, 7.6);
          camera.lookAt(curX * 0.3, 1.5 + py * 0.4, -14);

          trackTex.offset.y += dt * curSpd * 0.1;
          for (const p of props) { p.position.z += curSpd * dt; if (p.position.z > 14) p.position.z -= 220; }

          spawnT -= dt;
          if (spawnT <= 0) {
            spawnT = Math.max(0.55, 1.25 - (speed - 28) / 55);
            spawnObstacle();
          }

          coinT -= dt;
          if (coinT <= 0) {
            coinT = 0.72;
            const ln = LANES[Math.floor(Math.random() * 3)];
            const cy = jetT > 0 ? 5.2 : 1.05;
            for (let k = 0; k < 4; k++) {
              const cm = new THREE.Mesh(coinGeo, coinMat);
              cm.rotation.x = Math.PI / 2;
              cm.position.set(ln, cy, -110 - k * 3.2);
              scene.add(cm); coins.push({ mesh: cm });
            }
          }

          pwT -= dt;
          if (pwT <= 0) {
            pwT = 12 + Math.random() * 5;
            const types = ['magnet', 'shield', 'jet'];
            const type = types[Math.floor(Math.random() * types.length)];
            const col = type === 'magnet' ? 0xec4899 : type === 'shield' ? 0x38bdf8 : 0xf97316;
            const pm = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7 }));
            pm.position.set(LANES[Math.floor(Math.random() * 3)], 1.35, -120);
            scene.add(pm); powerups.push({ mesh: pm, type });
          }

          for (let i = coins.length - 1; i >= 0; i--) {
            const c = coins[i];
            c.mesh.position.z += curSpd * dt; c.mesh.rotation.z += dt * 4.5;
            if (magnetT > 0 && c.mesh.position.z > -22 && c.mesh.position.z < 4) {
              c.mesh.position.x += (curX - c.mesh.position.x) * Math.min(1, dt * 12);
              c.mesh.position.y += (py + 1.1 - c.mesh.position.y) * Math.min(1, dt * 10);
            }
            if (Math.abs(c.mesh.position.z) < 1.6 && Math.abs(c.mesh.position.x - curX) < 1.4 && Math.abs(c.mesh.position.y - (py + 1)) < 1.8) {
              G.addCoins(1); G.score += 25; SFX.coin(G.runCoins);
              scene.remove(c.mesh); coins.splice(i, 1); continue;
            }
            if (c.mesh.position.z > 12) { scene.remove(c.mesh); coins.splice(i, 1); }
          }

          for (let i = powerups.length - 1; i >= 0; i--) {
            const p = powerups[i];
            p.mesh.position.z += curSpd * dt; p.mesh.rotation.y += dt * 3;
            if (Math.abs(p.mesh.position.z) < 1.9 && Math.abs(p.mesh.position.x - curX) < 1.6) {
              SFX.powerup(); screenFlash('#34d399', 0.25);
              if (p.type === 'magnet') { magnetT = 9; spawnFloat(W / 2, H * 0.36, '🧲 MIKNATIS AKTİF!', '#f472b6', 24); }
              else if (p.type === 'shield') { shieldHits = 1; spawnFloat(W / 2, H * 0.36, '🛡️ KALKAN AKTİF!', '#38bdf8', 24); }
              else { jetT = 6.5; spawnFloat(W / 2, H * 0.36, '🚀 JETPACK UÇUŞU!', '#fb923c', 26); }
              scene.remove(p.mesh); powerups.splice(i, 1); continue;
            }
            if (p.mesh.position.z > 12) { scene.remove(p.mesh); powerups.splice(i, 1); }
          }

          for (let i = obstacles.length - 1; i >= 0; i--) {
            const o = obstacles[i];
            o.mesh.position.z += curSpd * dt;
            const dz = Math.abs(o.mesh.position.z);
            const dx = Math.abs(o.mesh.position.x - curX);
            if (!o.hit && dz < o.len * 0.5 + 0.55 && dx < 1.35) {
              if (o.kind === 'ramp') {
                o.hit = true; vy = 22; G.score += 120; SFX.powerup();
                spawnFloat(W / 2, H * 0.38, '⚡ SÜPER RAMPA +120!', '#34d399', 24);
              } else if (jetT <= 0 && invuln <= 0) {
                const safe = (o.kind === 'low' && py > 1.05) || (o.kind === 'high' && slideT > 0) || (o.kind === 'train' && py > 2.75);
                if (!safe) {
                  o.hit = true; scene.remove(o.mesh); obstacles.splice(i, 1);
                  if (shieldHits > 0) {
                    shieldHits = 0; G.shake = 10; SFX.explode(); screenFlash('#38bdf8', 0.3);
                    spawnFloat(W / 2, H * 0.4, '🛡️ KALKAN KIRILDI!', '#38bdf8', 24);
                  } else {
                    G.lives--; invuln = 1.5; G.shake = 15; SFX.hit(); screenFlash('#ef4444', 0.38);
                    spawnSparks(W / 2, H * 0.72, '#f43f5e', 22); G.setHud();
                    if (G.lives <= 0) G.gameOver({ star2: 1000, star3: 2800 });
                  }
                  continue;
                }
              }
            }
            if (o.mesh.position.z > 18) { scene.remove(o.mesh); obstacles.splice(i, 1); }
          }

          document.getElementById('uiDist').textContent = Math.floor(dist) + ' m';
          const pws = [];
          if (jetT > 0) pws.push('🚀 Jetpack ' + Math.ceil(jetT) + 's');
          if (magnetT > 0) pws.push('🧲 Mıknatıs ' + Math.ceil(magnetT) + 's');
          if (shieldHits > 0) pws.push('🛡️ Kalkan Hazır');
          G.setPowerups(pws);
          G.setHud();
        }

        renderer.render(scene, camera);
        renderFx(dt);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

module.exports = { buildActionRunner3D };
