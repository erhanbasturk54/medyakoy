/**
 * Poki-Sınıfı 3D Three.js Kule / Gökdelen İnşa Motoru (Stack 3D Pro)
 * - Gerçek Three.js 3D izometrik ışıklandırma, yumuşak gölgeler, canlı renk geçişli 3D bloklar
 * - Gerçek 3D kesme fiziği: Taşan blok parçaları yerçekimi ve dönüşle aşağı düşer!
 * - Mükemmel Oturtma: Parlayan şok dalgası halkası + yükselen müzikal nota + 5'li seride blok genişleme!
 */
const { buildPokiShell } = require("./poki-shell");

function buildStack3D(meta) {
  const skins = [
    { name: "Gökkuşağı Neon", icon: "🌈", color: "#38bdf8", color2: "#ec4899", hueStart: 195, hueStep: 14, price: 0 },
    { name: "Altın Mermer", icon: "🏛️", color: "#fbbf24", color2: "#d97706", hueStart: 35, hueStep: 7, price: 70 },
    { name: "Siber Zümrüt", icon: "💚", color: "#34d399", color2: "#059669", hueStart: 145, hueStep: 9, price: 150 },
    { name: "Magma Kristal", icon: "🔥", color: "#f43f5e", color2: "#9333ea", hueStart: 345, hueStep: 11, price: 260 }
  ];

  return buildPokiShell({
    title: meta.title,
    desc: meta.descriptionTr,
    instructions: meta.instructionsTr || "Tam hizaya geldiğinde EKRANA DOKUN, TIKLA veya BOŞLUK tuşuna bas! Kusursuz oturtarak kombo yap ve bloğu büyüt!",
    accent: meta.accent || "#f472b6",
    accent2: "#38bdf8",
    bg1: "#0d1026",
    bg2: "#261847",
    useThree: true,
    skins,
    hudExtraHtml: `<div class="pill"><span>🏗️</span> <b id="uiFloor">KAT 0</b></div>`,
    controlsHtml: `<div class="tgroup" style="width:100%;justify-content:center"><button class="tbtn tbtn-wide" id="tDrop" style="padding:0 34px;height:66px;font-size:18px">⬇️ BLOK BIRAK</button></div>`,
    gameJs: `
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.16;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0f1530);
      scene.fog = new THREE.Fog(0x0f1530, 18, 46);

      const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 120);
      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      });

      scene.add(new THREE.HemisphereLight(0xfef9c3, 0x1e1b4b, 0.92));
      const sun = new THREE.DirectionalLight(0xffffff, 1.25);
      sun.position.set(12, 24, 14); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      scene.add(sun);

      const BOX_H = 0.65, BASE_SIZE = 4.2;
      let stack = [], debris = [], rings = [], moving = null, startAt = 0;
      let axis = 'x', moveDir = 1, moveSpd = 4.6, perfectStreak = 0, camTargetY = 6.5;

      function colorForFloor(idx) {
        const sk = G.activeSkin();
        const hue = ((sk.hueStart || 195) + idx * (sk.hueStep || 12)) % 360;
        const c = new THREE.Color();
        c.setHSL(hue / 360, 0.82, 0.56);
        return c;
      }

      function makeBlock(w, d, y, x, z, floorIdx) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, BOX_H, d),
          new THREE.MeshStandardMaterial({ color: colorForFloor(floorIdx), roughness: 0.28, metalness: 0.18 })
        );
        mesh.position.set(x, y, z);
        mesh.castShadow = true; mesh.receiveShadow = true;
        scene.add(mesh);
        return { mesh, w, d, x, z, y };
      }

      function clearTower() {
        stack.forEach((b) => scene.remove(b.mesh)); stack = [];
        debris.forEach((d) => scene.remove(d.mesh)); debris = [];
        rings.forEach((r) => scene.remove(r.mesh)); rings = [];
        if (moving) { scene.remove(moving.mesh); moving = null; }
      }

      function spawnNext() {
        const top = stack[stack.length - 1];
        const floorIdx = stack.length;
        axis = floorIdx % 2 === 1 ? 'x' : 'z';
        moveDir = 1;
        moveSpd = Math.min(9.5, 4.4 + floorIdx * 0.14);
        const startOff = -3.9;
        const x = axis === 'x' ? startOff : top.x;
        const z = axis === 'z' ? startOff : top.z;
        moving = makeBlock(top.w, top.d, top.y + BOX_H, x, z, floorIdx);
        camTargetY = top.y + 6.5;
        sun.position.set(12, top.y + 22, 14);
        sun.target.position.set(top.x, top.y, top.z);
        sun.target.updateMatrixWorld();
      }

      function initBase() {
        clearTower();
        // Temel kaide
        const ped = new THREE.Mesh(
          new THREE.BoxGeometry(BASE_SIZE, 6, BASE_SIZE),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
        );
        ped.position.set(0, -3 - BOX_H / 2, 0); ped.receiveShadow = true;
        scene.add(ped);
        stack.push({ mesh: ped, w: BASE_SIZE, d: BASE_SIZE, x: 0, z: 0, y: -BOX_H });
        stack.push(makeBlock(BASE_SIZE, BASE_SIZE, 0, 0, 0, 0));
        perfectStreak = 0; camTargetY = 6.5;
        document.getElementById('uiFloor').textContent = 'KAT 0';
      }

      function spawnRing(x, y, z, w, d) {
        const geo = new THREE.RingGeometry(Math.max(w, d) * 0.55, Math.max(w, d) * 0.65, 32);
        const mat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y - BOX_H * 0.45, z);
        scene.add(mesh); rings.push({ mesh, life: 0.55 });
      }

      function dropBlock() {
        if (G.state !== 'playing' || !moving) return;
        if (performance.now() - startAt < 320) return;
        const top = stack[stack.length - 1];
        const diff = axis === 'x' ? moving.x - top.x : moving.z - top.z;
        const size = axis === 'x' ? top.w : top.d;
        const overlap = size - Math.abs(diff);

        if (overlap <= 0.08) {
          debris.push({ mesh: moving.mesh, vy: -1, rx: (Math.random() - 0.5) * 4, rz: (Math.random() - 0.5) * 4 });
          moving = null; G.lives--; G.shake = 12; SFX.hit(); screenFlash('#ef4444', 0.35); G.setHud();
          if (G.lives <= 0) {
            G.gameOver({ star2: 450, star3: 1200 });
          } else {
            spawnFloat(W * 0.5, H * 0.4, '⚠️ ISKALADIN! KALAN CAN: ' + G.lives, '#f43f5e', 22);
            spawnNext();
          }
          return;
        }

        const isPerfect = Math.abs(diff) < 0.22;
        scene.remove(moving.mesh);
        let newW = top.w, newD = top.d, newX = top.x, newZ = top.z;

        if (isPerfect) {
          perfectStreak++;
          if (perfectStreak >= 4) {
            newW = Math.min(BASE_SIZE, newW + 0.28);
            newD = Math.min(BASE_SIZE, newD + 0.28);
          }
          G.combo = Math.min(10, perfectStreak + 1);
          const pts = 80 * G.combo;
          G.score += pts; G.addCoins(3);
          SFX.perfect(perfectStreak);
          spawnRing(newX, moving.y, newZ, newW, newD);
          spawnSparks(W * 0.5, H * 0.5, '#fde047', 16);
          spawnFloat(W * 0.5, H * 0.36, (perfectStreak >= 4 ? '🌟 BÜYÜME + KUSURSUZ! +' : '✨ KUSURSUZ! +') + pts, '#fde047', 26);
        } else {
          perfectStreak = 0; G.combo = 1;
          G.score += 35; G.addCoins(1); SFX.click();
          if (axis === 'x') {
            newW = overlap;
            newX = top.x + diff / 2;
            const cutW = Math.abs(diff);
            const cutX = newX + (diff > 0 ? (newW + cutW) / 2 : -(newW + cutW) / 2);
            const dm = makeBlock(cutW, top.d, moving.y, cutX, newZ, stack.length);
            debris.push({ mesh: dm.mesh, vy: 0, rx: 0, rz: diff > 0 ? -2.8 : 2.8 });
          } else {
            newD = overlap;
            newZ = top.z + diff / 2;
            const cutD = Math.abs(diff);
            const cutZ = newZ + (diff > 0 ? (newD + cutD) / 2 : -(newD + cutD) / 2);
            const dm = makeBlock(top.w, cutD, moving.y, newX, cutZ, stack.length);
            debris.push({ mesh: dm.mesh, vy: 0, rx: diff > 0 ? 2.8 : -2.8, rz: 0 });
          }
        }

        const placed = makeBlock(newW, newD, moving.y, newX, newZ, stack.length);
        stack.push(placed);
        moving = null;
        document.getElementById('uiFloor').textContent = 'KAT ' + (stack.length - 2);
        G.setHud();
        spawnNext();
      }

      window.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') dropBlock(); });
      canvas.addEventListener('pointerdown', () => dropBlock());
      document.getElementById('tDrop')?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); dropBlock(); });

      G.onReset = () => { startAt = performance.now(); initBase(); spawnNext(); };
      initBase();

      let menuA = 0, last = performance.now();
      function loop(now) {
        const dt = Math.min((now - last) / 1000, 0.05); last = now;

        if (G.state === 'menu') {
          menuA += dt * 0.4;
          camera.position.set(Math.sin(menuA) * 11, 7.5, Math.cos(menuA) * 11);
          camera.lookAt(0, 0.5, 0);
        } else {
          if (G.state === 'playing' && moving) {
            if (axis === 'x') {
              moving.x += moveDir * moveSpd * dt;
              if (moving.x > 6.2) { moving.x = 6.2; moveDir = -1; }
              if (moving.x < -6.2) { moving.x = -6.2; moveDir = 1; }
              moving.mesh.position.x = moving.x;
            } else {
              moving.z += moveDir * moveSpd * dt;
              if (moving.z > 6.2) { moving.z = 6.2; moveDir = -1; }
              if (moving.z < -6.2) { moving.z = -6.2; moveDir = 1; }
              moving.mesh.position.z = moving.z;
            }
          }
          // Düşen kesilmiş parçalar
          for (let i = debris.length - 1; i >= 0; i--) {
            const d = debris[i];
            d.vy -= 26 * dt; d.mesh.position.y += d.vy * dt;
            d.mesh.rotation.x += d.rx * dt; d.mesh.rotation.z += d.rz * dt;
            if (d.mesh.position.y < camTargetY - 22) { scene.remove(d.mesh); debris.splice(i, 1); }
          }
          // Şok dalgaları
          for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i]; r.life -= dt;
            r.mesh.scale.addScalar(dt * 3.2); r.mesh.material.opacity = Math.max(0, r.life * 1.6);
            if (r.life <= 0) { scene.remove(r.mesh); rings.splice(i, 1); }
          }

          const topY = stack[stack.length - 1]?.y || 0;
          const sx = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 0.04 : 0;
          G.shake *= 0.85;
          camera.position.x += (9.5 + sx - camera.position.x) * Math.min(1, dt * 5);
          camera.position.z += (9.5 - camera.position.z) * Math.min(1, dt * 5);
          camera.position.y += (camTargetY - camera.position.y) * Math.min(1, dt * 5);
          camera.lookAt(0, topY + 0.6, 0);
        }

        renderer.render(scene, camera);
        renderFx(dt);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    `
  });
}

module.exports = { buildStack3D };
