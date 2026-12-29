/**
 * Poki-Sınıfı 3D Three.js Yarış & Drift Motoru
 * - Gerçek 3D WebGL + ACESFilmic ışıklandırma + gölgeler + prosedürel asfalt & bina dokuları
 * - Çok parçalı 3D süper spor araba, dönen jantlar, far ışıkları, GT kanat, çift nitro alevi
 * - Yakın geçiş ("MAKAS! +100"), Nitro FOV hız efekti, Mıknatıs, Enerji Kalkanı, 4 açılabilir 3D araba
 */
const { buildPokiShell } = require("./poki-shell");

function buildRacing3D(meta) {
  const theme = meta.theme || "neon-city";
  const palette = theme === "sunset"
    ? { sky: 0x2b103a, fog: 0x3b1747, acc: "#fb923c", acc2: "#f43f5e", bg1: "#1a0b2e", bg2: "#4a1942", roadLamp: 0xfb923c }
    : theme === "canyon"
    ? { sky: 0x1c1221, fog: 0x2d1829, acc: "#fbbf24", acc2: "#f97316", bg1: "#1c1221", bg2: "#3b1d2a", roadLamp: 0xfbbf24 }
    : { sky: 0x070c1f, fog: 0x0c1530, acc: "#38bdf8", acc2: "#a855f7", bg1: "#070c1f", bg2: "#162044", roadLamp: 0x38bdf8 };

  const skins = [
    { name: "Turkuaz GT", icon: "🏎️", color: "#38bdf8", color2: "#0284c7", hex: 0x38bdf8, price: 0 },
    { name: "Ateş Ferrari", icon: "🔥", color: "#ef4444", color2: "#b91c1c", hex: 0xef4444, price: 80 },
    { name: "Siber Lambo", icon: "⚡", color: "#a855f7", color2: "#6d28d9", hex: 0xa855f7, price: 180 },
    { name: "Altın Hiperkar", icon: "👑", color: "#fbbf24", color2: "#d97706", hex: 0xfbbf24, price: 320 }
  ];

  return buildPokiShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr || "Bilgisayar: A/D veya Sol/Sağ ok ile şerit değiştir, Boşluk / W ile NİTRO aç. Mobil: Sola/sağa kaydır veya alttaki butonları kullan.",
    accent: palette.acc,
    accent2: palette.acc2,
    bg1: palette.bg1,
    bg2: palette.bg2,
    startLives: meta.startLives,
    speedMult: meta.speedMult,
    useThree: true,
    skins,
    hudExtraHtml: `<div class="pill"><span>⚡</span> <b id="uiSpeed">140 km/s</b></div><div class="pill" style="min-width:92px"><span>NİTRO</span><div style="width:48px;height:8px;background:rgba(255,255,255,0.16);border-radius:99px;overflow:hidden"><div id="uiNitroBar" style="width:100%;height:100%;background:linear-gradient(90deg,#38bdf8,#f472b6)"></div></div></div>`,
    controlsHtml: `<div class="tgroup"><button class="tbtn" id="tLeft">◀</button><button class="tbtn" id="tRight">▶</button></div><div class="tgroup"><button class="tbtn tbtn-wide" id="tNitro">⚡ NİTRO</button></div>`,
    gameJs: `
      bindHold('tLeft', 'ArrowLeft');
      bindHold('tRight', 'ArrowRight');
      bindHold('tNitro', 'Space');

      // --- THREE.JS SAHNE, IŞIK VE PROSEDÜREL DOKULAR ---
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(${palette.sky});
      scene.fog = new THREE.FogExp2(${palette.fog}, 0.011);

      const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 240);
      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      });

      // Işıklandırma (Hemisphere + Gölgeli Ana Işık + Araba Far/Nitro Işığı)
      scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 0.85));
      const sun = new THREE.DirectionalLight(0xfff5e0, 1.45);
      sun.position.set(18, 32, 14);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 2; sun.shadow.camera.far = 110;
      sun.shadow.camera.left = -22; sun.shadow.camera.right = 22;
      sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40;
      scene.add(sun);

      const rimLight = new THREE.DirectionalLight(${palette.roadLamp}, 0.75);
      rimLight.position.set(-16, 12, -30);
      scene.add(rimLight);

      // Gökyüzü güneşi / ay parlaması
      const sunOrb = new THREE.Mesh(
        new THREE.CircleGeometry(18, 32),
        new THREE.MeshBasicMaterial({ color: ${palette.roadLamp}, fog: false })
      );
      sunOrb.position.set(0, 26, -180);
      scene.add(sunOrb);

      // Prosedürel Asfalt Dokusu (4 şerit + kenar çizgileri + doku grenleri)
      function makeRoadTex() {
        const c = document.createElement('canvas'); c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = '#182032'; g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 4500; i++) {
          g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
          g.fillRect(Math.random() * 512, Math.random() * 512, 3, 6);
        }
        // Kenar neon çizgileri
        g.fillStyle = ACCENT; g.fillRect(10, 0, 10, 512); g.fillRect(492, 0, 10, 512);
        // Şerit çizgileri
        g.fillStyle = 'rgba(255,255,255,0.65)';
        [128, 256, 384].forEach((x) => {
          for (let y = 0; y < 512; y += 64) g.fillRect(x - 3, y, 6, 34);
        });
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1, 24);
        return tex;
      }
      function makeBuildingTex() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#0f172a'; g.fillRect(0, 0, 128, 256);
        for (let y = 10; y < 248; y += 16) {
          for (let x = 8; x < 120; x += 18) {
            const lit = Math.random() > 0.42;
            g.fillStyle = lit ? (Math.random() > 0.35 ? '#fef08a' : ACCENT) : '#1e293b';
            g.fillRect(x, y, 10, 9);
          }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        return tex;
      }

      const roadTex = makeRoadTex();
      const ROAD_W = 14;
      const LANES = [-4.6, -1.55, 1.55, 4.6];
      const roadMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(ROAD_W, 280),
        new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.72, metalness: 0.12 })
      );
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.position.z = -110;
      roadMesh.receiveShadow = true;
      scene.add(roadMesh);

      // Zemin yan çimen/şehir alanı
      const groundMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(240, 280),
        new THREE.MeshStandardMaterial({ color: 0x0b1224, roughness: 0.95 })
      );
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.position.set(0, -0.05, -110);
      scene.add(groundMesh);

      // Bariyerler
      const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 });
      const glowRailMat = new THREE.MeshBasicMaterial({ color: ${palette.roadLamp} });
      [-ROAD_W / 2 - 0.35, ROAD_W / 2 + 0.35].forEach((x) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 280), railMat);
        rail.position.set(x, 0.38, -110); scene.add(rail);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 280), glowRailMat);
        strip.position.set(x, 0.62, -110); scene.add(strip);
      });

      // Akan 3D Şehir Binaları & Neon Kemerler
      const bTex = makeBuildingTex();
      const props = [];
      const bMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.6, metalness: 0.25 });
      const archMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
      for (let i = 0; i < 24; i++) {
        const z = -i * 11;
        [-1, 1].forEach((side) => {
          const bw = 4 + Math.random() * 5, bh = 8 + Math.random() * 24, bd = 5 + Math.random() * 4;
          const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
          b.position.set(side * (ROAD_W / 2 + 3.5 + bw / 2 + Math.random() * 4), bh / 2, z);
          scene.add(b); props.push(b);
        });
        if (i % 4 === 0) {
          const arch = new THREE.Group();
          const pL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.4, 0.45), archMat);
          pL.position.set(-ROAD_W / 2 - 0.5, 3.2, 0);
          const pR = pL.clone(); pR.position.x = ROAD_W / 2 + 0.5;
          const top = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 1.6, 0.4, 0.5), archMat);
          top.position.set(0, 6.3, 0);
          const neon = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 0.6, 0.14, 0.55), glowRailMat);
          neon.position.set(0, 6.08, 0);
          arch.add(pL, pR, top, neon);
          arch.position.z = z; scene.add(arch); props.push(arch);
        }
      }

      // --- 3D SÜPER SPOR ARABA OLUŞTURUCU ---
      function buildCarMesh(bodyHex, isPlayer) {
        const g = new THREE.Group();
        const paint = new THREE.MeshStandardMaterial({ color: bodyHex, metalness: 0.62, roughness: 0.22 });
        const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.15 });
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });

        // Ana alt gövde
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.52, 4.1), paint);
        base.position.y = 0.52; base.castShadow = true; base.receiveShadow = true; g.add(base);
        // Ön kaput eğimi
        const hood = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.26, 1.45), paint);
        hood.position.set(0, 0.78, -1.05); hood.rotation.x = 0.14; hood.castShadow = true; g.add(hood);
        // Kabin + Camlar
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 1.85), dark);
        cabin.position.set(0, 1.02, 0.18); cabin.castShadow = true; g.add(cabin);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.12, 1.35), paint);
        roof.position.set(0, 1.31, 0.22); g.add(roof);

        // GT Arka Kanat (Spoiler)
        if (isPlayer) {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.1, 0.42), dark);
          wing.position.set(0, 1.16, 1.82); wing.castShadow = true; g.add(wing);
          [-0.65, 0.65].forEach((sx) => {
            const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.22), dark);
            strut.position.set(sx, 0.94, 1.82); g.add(strut);
          });
        }

        // Farlar & Stoplar
        const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
        const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
        [-0.62, 0.62].forEach((lx) => {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), headMat);
          hl.position.set(lx, 0.6, -2.06); g.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.1), tailMat);
          tl.position.set(lx, 0.62, 2.06); g.add(tl);
        });

        // 4 Dönen Tekerlek
        const wheels = [];
        [[-0.98, 0.36, -1.25], [0.98, 0.36, -1.25], [-0.98, 0.36, 1.25], [0.98, 0.36, 1.25]].forEach(([wx, wy, wz]) => {
          const wg = new THREE.Group(); wg.position.set(wx, wy, wz);
          const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 14), wheelMat);
          tire.rotation.z = Math.PI / 2; tire.castShadow = true; wg.add(tire);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.32, 8), rimMat);
          rim.rotation.z = Math.PI / 2; wg.add(rim);
          g.add(wg); wheels.push(wg);
        });

        // Oyuncu Nitro Alevleri & Far Işığı & Kalkan
        let flames = [], shieldMesh = null, nitroLight = null;
        if (isPlayer) {
          const fMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
          [-0.42, 0.42].forEach((fx) => {
            const fl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.5, 8), fMat);
            fl.rotation.x = Math.PI / 2; fl.position.set(fx, 0.42, 2.75); fl.visible = false;
            g.add(fl); flames.push(fl);
          });
          nitroLight = new THREE.PointLight(0x38bdf8, 1.2, 16);
          nitroLight.position.set(0, 1.1, -2.5); g.add(nitroLight);
          shieldMesh = new THREE.Mesh(
            new THREE.SphereGeometry(2.55, 20, 16),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, wireframe: true })
          );
          shieldMesh.position.y = 0.9; shieldMesh.visible = false; g.add(shieldMesh);
        }
        return { group: g, paint, wheels, flames, shieldMesh, nitroLight };
      }

      const player = buildCarMesh(G.activeSkin().hex || 0x38bdf8, true);
      scene.add(player.group);

      G.onSkinChange = (sk) => {
        player.paint.color.setHex(sk.hex || 0x38bdf8);
      };

      // --- OYUN VARLIKLARI & DURUM ---
      let px = 0, pvx = 0, speed = 38, nitro = 100, invuln = 0, magnetT = 0, shieldHits = 0;
      let spawnT = 0, coinT = 0, pwT = 7, comboTimer = 0, menuAngle = 0;
      const enemies = [], coins = [], powerups = [];

      const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.16, 16);
      const coinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.18, emissive: 0x78350f, emissiveIntensity: 0.35 });
      const enemyColors = [0xf43f5e, 0xf97316, 0x22c55e, 0xeab308, 0xec4899, 0x6366f1];

      function clearEntities() {
        enemies.forEach((e) => scene.remove(e.mesh.group)); enemies.length = 0;
        coins.forEach((c) => scene.remove(c.mesh)); coins.length = 0;
        powerups.forEach((p) => scene.remove(p.mesh)); powerups.length = 0;
      }

      G.onReset = () => {
        clearEntities();
        px = 0; pvx = 0; speed = 40; nitro = 100; invuln = 0; magnetT = 0; shieldHits = 0;
        spawnT = 0.7; coinT = 0.5; pwT = 8; comboTimer = 0;
        player.group.position.set(0, 0, 0);
        player.shieldMesh.visible = false;
        player.paint.color.setHex(G.activeSkin().hex || 0x38bdf8);
      };

      swipeHandlers = {
        left: () => { if (G.state === 'playing') pvx = -15; },
        right: () => { if (G.state === 'playing') pvx = 15; },
        up: () => { if (G.state === 'playing' && nitro > 15) { keys.Space = true; setTimeout(() => { keys.Space = false; }, 1100); } }
      };

      let last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;

        if (G.state === 'menu') {
          menuAngle += dt * 0.45;
          roadTex.offset.y += dt * 1.4;
          player.wheels.forEach((w) => { w.rotation.x -= dt * 8; });
          camera.position.set(Math.sin(menuAngle) * 6.5, 2.8, Math.cos(menuAngle) * 6.5);
          camera.lookAt(0, 0.85, 0);
          renderer.render(scene, camera);
          renderFx(dt);
          requestAnimationFrame(loop);
          return;
        }

        if (G.state === 'playing') {
          const boosting = (keys.Space || keys.ArrowUp || keys.KeyW) && nitro > 2;
          if (boosting) nitro = Math.max(0, nitro - dt * 36);
          else nitro = Math.min(100, nitro + dt * 9);

          speed = Math.min(92, speed + dt * 1.45);
          const curSpd = speed * SPEED_MULT * (boosting ? 1.55 : 1);
          G.score += dt * (boosting ? 45 : 22) * G.combo;

          if (comboTimer > 0) {
            comboTimer -= dt;
            if (comboTimer <= 0) { G.combo = 1; G.setHud(); }
          }
          if (invuln > 0) invuln -= dt;
          if (magnetT > 0) magnetT -= dt;

          // Direksiyon + Drift
          const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
          pvx += (dir * 16.5 - pvx) * Math.min(1, dt * 11);
          px = Math.max(-ROAD_W / 2 + 1.35, Math.min(ROAD_W / 2 - 1.35, px + pvx * dt));
          player.group.position.x = px;
          player.group.rotation.y = -pvx * 0.022;
          player.group.rotation.z = -pvx * 0.014;
          player.group.visible = invuln <= 0 || Math.floor(now / 70) % 2 === 0;
          player.wheels.forEach((w) => { w.rotation.x -= dt * curSpd * 0.45; });
          player.flames.forEach((f) => {
            f.visible = boosting;
            if (boosting) f.scale.set(1, 0.8 + Math.random() * 0.7, 1);
          });
          player.shieldMesh.visible = shieldHits > 0;
          if (shieldHits > 0) player.shieldMesh.rotation.y += dt * 2.5;

          // Kamera FOV Nitro Efekti + Dinamik Takip
          const targetFov = boosting ? 76 : 60;
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7);
          camera.updateProjectionMatrix();
          const shakeX = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 0.04 : 0;
          const shakeY = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 0.04 : 0;
          G.shake *= 0.85;
          camera.position.set(px * 0.58 + shakeX, 4.1 + shakeY, 8.2);
          camera.lookAt(px * 0.35, 1.0, -16);

          // Yol & Çevre Akışı
          roadTex.offset.y += dt * curSpd * 0.095;
          for (const p of props) {
            p.position.z += curSpd * dt;
            if (p.position.z > 18) p.position.z -= 264;
          }

          // Trafik Üretimi
          spawnT -= dt;
          if (spawnT <= 0) {
            spawnT = Math.max(0.36, 1.15 - (speed - 40) / 85);
            const lane = Math.floor(Math.random() * 4);
            const col = enemyColors[Math.floor(Math.random() * enemyColors.length)];
            const em = buildCarMesh(col, false);
            em.group.position.set(LANES[lane], 0, -155);
            scene.add(em.group);
            enemies.push({ mesh: em, x: LANES[lane], z: -155, spd: curSpd * (0.48 + Math.random() * 0.22), nearMissed: false });
          }

          // Altın Şeridi Üretimi
          coinT -= dt;
          if (coinT <= 0) {
            coinT = 0.85;
            const lx = LANES[Math.floor(Math.random() * 4)];
            for (let k = 0; k < 3; k++) {
              const cm = new THREE.Mesh(coinGeo, coinMat);
              cm.rotation.x = Math.PI / 2;
              cm.position.set(lx, 0.9, -145 - k * 4.2);
              scene.add(cm);
              coins.push({ mesh: cm });
            }
          }

          // Güçlendirme (Mıknatıs / Kalkan / Nitro)
          pwT -= dt;
          if (pwT <= 0) {
            pwT = 10 + Math.random() * 5;
            const types = ['magnet', 'shield', 'nitro'];
            const type = types[Math.floor(Math.random() * types.length)];
            const pCol = type === 'magnet' ? 0xec4899 : type === 'shield' ? 0x38bdf8 : 0xfbbf24;
            const pm = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.85, 0),
              new THREE.MeshStandardMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 0.65, metalness: 0.5, roughness: 0.2 })
            );
            pm.position.set(LANES[Math.floor(Math.random() * 4)], 1.25, -150);
            scene.add(pm);
            powerups.push({ mesh: pm, type });
          }

          // Altın Toplama + Mıknatıs
          for (let i = coins.length - 1; i >= 0; i--) {
            const c = coins[i];
            c.mesh.position.z += curSpd * dt;
            c.mesh.rotation.z += dt * 4.5;
            if (magnetT > 0 && c.mesh.position.z > -28 && c.mesh.position.z < 5) {
              c.mesh.position.x += (px - c.mesh.position.x) * Math.min(1, dt * 11);
              c.mesh.position.z += (0 - c.mesh.position.z) * Math.min(1, dt * 5);
            }
            if (Math.abs(c.mesh.position.z) < 2.2 && Math.abs(c.mesh.position.x - px) < 1.8) {
              G.addCoins(2); G.score += 35 * G.combo;
              SFX.coin(G.combo); spawnSparks(W * 0.5, H * 0.72, '#fbbf24', 10);
              scene.remove(c.mesh); coins.splice(i, 1); continue;
            }
            if (c.mesh.position.z > 14) { scene.remove(c.mesh); coins.splice(i, 1); }
          }

          // Güçlendirme Toplama
          for (let i = powerups.length - 1; i >= 0; i--) {
            const p = powerups[i];
            p.mesh.position.z += curSpd * dt;
            p.mesh.rotation.y += dt * 3; p.mesh.rotation.x += dt * 2;
            if (Math.abs(p.mesh.position.z) < 2.4 && Math.abs(p.mesh.position.x - px) < 2.0) {
              SFX.powerup(); screenFlash('#38bdf8', 0.25);
              if (p.type === 'magnet') { magnetT = 9; spawnFloat(W / 2, H * 0.36, '🧲 MIKNATIS AKTİF!', '#f472b6', 24); }
              else if (p.type === 'shield') { shieldHits = 1; spawnFloat(W / 2, H * 0.36, '🛡️ ENERJİ KALKANI!', '#38bdf8', 24); }
              else { nitro = 100; G.score += 150; spawnFloat(W / 2, H * 0.36, '⚡ TAM NİTRO DOLUM!', '#fbbf24', 24); }
              scene.remove(p.mesh); powerups.splice(i, 1); continue;
            }
            if (p.mesh.position.z > 14) { scene.remove(p.mesh); powerups.splice(i, 1); }
          }

          // Trafik Çarpışma & YAKIN GEÇİŞ (MAKAS!)
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            e.z += e.spd * dt;
            e.mesh.group.position.z = e.z;
            e.mesh.wheels.forEach((w) => { w.rotation.x -= dt * 14; });

            const dx = Math.abs(e.x - px), dz = Math.abs(e.z);
            if (!e.nearMissed && e.z > 1.5 && e.z < 5.5 && dx > 1.85 && dx < 3.6) {
              e.nearMissed = true;
              G.combo = Math.min(8, G.combo + 1); comboTimer = 3.5;
              const bonus = 100 * G.combo;
              G.score += bonus; nitro = Math.min(100, nitro + 18);
              SFX.perfect(G.combo);
              spawnFloat(W * 0.5, H * 0.4, '🔥 MAKAS! +' + bonus, '#fde047', 26);
              G.setHud();
            }

            if (invuln <= 0 && dz < 3.6 && dx < 1.8) {
              scene.remove(e.mesh.group); enemies.splice(i, 1);
              if (shieldHits > 0) {
                shieldHits = 0; G.shake = 10; SFX.explode(); screenFlash('#38bdf8', 0.35);
                spawnFloat(W / 2, H * 0.4, '🛡️ KALKAN KURTARDI!', '#38bdf8', 24);
              } else {
                G.lives--; G.combo = 1; invuln = 1.6; G.shake = 16; SFX.explode(); screenFlash('#ef4444', 0.4);
                spawnSparks(W * 0.5, H * 0.72, '#ef4444', 24);
                G.setHud();
                if (G.lives <= 0) G.gameOver({ star2: 1200, star3: 3200 });
              }
              continue;
            }
            if (e.z > 18) { scene.remove(e.mesh.group); enemies.splice(i, 1); }
          }

          // HUD Güncelle
          document.getElementById('uiSpeed').textContent = Math.round(curSpd * 3.4) + ' km/s';
          document.getElementById('uiNitroBar').style.width = Math.round(nitro) + '%';
          const pws = [];
          if (magnetT > 0) pws.push('🧲 Mıknatıs ' + Math.ceil(magnetT) + 's');
          if (shieldHits > 0) pws.push('🛡️ Kalkan Hazır');
          if (boosting) pws.push('⚡ NİTRO!');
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

module.exports = { buildRacing3D };
