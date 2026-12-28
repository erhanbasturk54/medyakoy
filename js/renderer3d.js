window.MedyaKoy = window.MedyaKoy || {};

(function () {
  const { WORLD, BUILDINGS, RESOURCE_FIELDS, WAYPOINTS, ROAD_EDGES, TREES, LANTERNS } = window.MedyaKoy;
  const SCALE = 0.08;

  function to3D(x, y) {
    return {
      x: (x - WORLD.centerX) * SCALE,
      z: (y - WORLD.centerY) * SCALE
    };
  }

  // --- PROSEDÜREL PBR DOKU ÜRETİCİ (Çimen, Taş, Kiremit, Ahşap Kiriş, Buğday) ---
  function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    return tex;
  }

  function createTextures() {
    // 1. Organik Travian Çayır Çimeni
    const grass = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = "#5b8e3e";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1800; i++) {
        const x = (i * 73) % s;
        const y = (i * 139) % s;
        ctx.fillStyle = i % 3 === 0 ? "#6ea34a" : i % 3 === 1 ? "#4b7b32" : "#7cb352";
        ctx.fillRect(x, y, 4, 3);
      }
    }, 18, 18);

    // 2. Köy İçi Kumlu Arnavut Kaldırımı
    const courtyard = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = "#d4bc89";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const x = (i * 67) % s;
        const y = (i * 113) % s;
        ctx.fillStyle = i % 2 === 0 ? "rgba(180,148,96,0.45)" : "rgba(235,220,180,0.45)";
        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      // Hafif taş doku ızgarası
      ctx.strokeStyle = "rgba(120,94,58,0.18)";
      ctx.lineWidth = 1.5;
      for (let y = 0; y < s; y += 24) {
        for (let x = 0; x < s; x += 28) {
          const ox = (y / 24) % 2 === 0 ? 0 : 14;
          ctx.strokeRect(x + ox, y, 26, 22);
        }
      }
    }, 8, 8);

    // 3. Ortaçağ Taş Sur Dokusu
    const stone = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = "#8a7f6f";
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * 24;
        for (let x = -24; x < s + 24; x += 48) {
          const shade = 122 + ((r * 19 + x) % 32);
          ctx.fillStyle = `rgb(${shade + 12}, ${shade + 4}, ${shade - 8})`;
          ctx.fillRect(x + offset + 2, r * rh + 2, 44, rh - 4);
        }
      }
    }, 10, 2);

    // 4. Ahşap Kirişli Travian Sıva Duvar
    const plaster = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = "#f4e6ca";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = "rgba(160,130,90,0.08)";
        ctx.fillRect((i * 53) % s, (i * 97) % s, 6, 6);
      }
      // Koyu meşe ahşap kirişler
      ctx.fillStyle = "#5c3a21";
      ctx.fillRect(0, 0, s, 14);
      ctx.fillRect(0, s - 14, s, 14);
      ctx.fillRect(0, s / 2 - 6, s, 12);
      ctx.fillRect(0, 0, 14, s);
      ctx.fillRect(s - 14, 0, 14, s);
      ctx.fillRect(s / 2 - 6, 0, 12, s);
      // Çapraz destek kirişleri
      ctx.strokeStyle = "#5c3a21";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(10, s - 10);
      ctx.lineTo(s / 2, s / 2);
      ctx.moveTo(s - 10, s - 10);
      ctx.lineTo(s / 2, s / 2);
      ctx.stroke();
    }, 1, 1);

    // 5. Kiremit Çatı Dokusu (Bump için de kullanılır)
    const roof = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = "#d9d9d9";
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 22) {
        const off = (y / 22) % 2 === 0 ? 0 : 14;
        for (let x = -14; x < s + 14; x += 28) {
          ctx.fillStyle = "rgba(255,255,255,0.22)";
          ctx.fillRect(x + off + 1, y + 1, 25, 18);
          ctx.fillStyle = "rgba(0,0,0,0.26)";
          ctx.fillRect(x + off, y + 19, 28, 3);
        }
      }
    }, 3, 2);

    // 6. Altın Buğday Tarlası Dokusu
    const wheat = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = "#d99b26";
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 12) {
        ctx.fillStyle = y % 24 === 0 ? "#f3c74d" : "#b87e18";
        ctx.fillRect(0, y, s, 6);
      }
    }, 3, 3);

    return { grass, courtyard, stone, plaster, roof, wheat };
  }

  class VillageRenderer3D {
    constructor(canvas, sim) {
      this.canvas = canvas;
      this.sim = sim;
      this.overlay = document.getElementById("overlay3d");
      this.is3D = true;

      this.showLabels = true;
      this.selectedAgentId = null;
      this.followAgentId = null;
      this.time = 0;

      // 3D Küresel Kamera Durumu
      this.orbit = {
        theta: 0.0,       // Yatay açı (360°)
        phi: 0.88,        // Dikey eğim (radyan)
        radius: 76,       // Uzaklık
        target: new THREE.Vector3(0, 0, 2)
      };

      // ui.js uyumluluğu için cam.zoom proxy
      const self = this;
      this.cam = {
        get x() { return WORLD.centerX + self.orbit.target.x / SCALE; },
        set x(v) { self.orbit.target.x = (v - WORLD.centerX) * SCALE; },
        get y() { return WORLD.centerY + self.orbit.target.z / SCALE; },
        set y(v) { self.orbit.target.z = (v - WORLD.centerY) * SCALE; },
        get zoom() { return 76 / self.orbit.radius; },
        set zoom(z) { self.orbit.radius = Math.max(24, Math.min(130, 76 / Math.max(0.4, z))); }
      };

      this.initScene();
      this.textures = createTextures();
      this.windowMaterials = [];
      this.torchLights = [];
      this.smokePuffs = [];
      this.agentMeshes = new Map();
      this.buildingLabels = [];
      this.agentLabels = new Map();
      this.agentBubbles = new Map();
      this.raycaster = new THREE.Raycaster();
      this.pickables = [];

      this.buildTerrain();
      this.buildResourceFields();
      this.buildWallAndGate();
      this.buildRoads();
      this.buildBuildings();
      this.buildTrees();
      this.buildTorches();
      this.buildAgents();

      this.resize();
      this.updateCamera();
    }

    initScene() {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: "high-performance"
      });
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x87ceeb);
      this.scene.fog = new THREE.FogExp2(0x9bd3c8, 0.0042);

      this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.5, 420);

      // Işıklandırma (Gökyüzü Dolgu + Gerçek Gölge Düşüren Güneş)
      this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4d7c3f, 0.72);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.35);
      this.sunLight.position.set(45, 72, 35);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 2048;
      this.sunLight.shadow.mapSize.height = 2048;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 220;
      const d = 82;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.scene.add(this.sunLight);
    }

    buildTerrain() {
      // Geniş 3D çayır zemini
      const groundGeo = new THREE.PlaneGeometry(360, 360);
      const groundMat = new THREE.MeshStandardMaterial({
        map: this.textures.grass,
        roughness: 0.92,
        metalness: 0.0
      });
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.scene.add(ground);

      // Sur içi yükseltilmiş sıcak Travian kumlu avlusu (elips disk)
      const rx = WORLD.wallRx * SCALE;
      const ry = WORLD.wallRy * SCALE;
      const courtGeo = new THREE.CylinderGeometry(1, 1.03, 0.55, 64);
      const courtMat = new THREE.MeshStandardMaterial({
        map: this.textures.courtyard,
        bumpMap: this.textures.courtyard,
        bumpScale: 0.08,
        roughness: 0.88
      });
      const court = new THREE.Mesh(courtGeo, courtMat);
      court.scale.set(rx, 1, ry);
      court.position.y = 0.22;
      court.receiveShadow = true;
      this.scene.add(court);

      // Güney kapısından dışarı uzanan 3D kervan yolu
      const roadGeo = new THREE.BoxGeometry(6.8, 0.16, 26);
      const roadMat = new THREE.MeshStandardMaterial({ map: this.textures.courtyard, roughness: 0.9 });
      const southRoad = new THREE.Mesh(roadGeo, roadMat);
      southRoad.position.set(0, 0.08, ry + 12);
      southRoad.receiveShadow = true;
      this.scene.add(southRoad);
    }

    buildResourceFields() {
      if (!RESOURCE_FIELDS) return;
      for (const f of RESOURCE_FIELDS) {
        const p = to3D(f.x, f.y);
        const rx = f.rx * SCALE;
        const ry = f.ry * SCALE;
        const group = new THREE.Group();
        group.position.set(p.x, 0.06, p.z);

        let mat;
        if (f.type === "crop") {
          mat = new THREE.MeshStandardMaterial({ map: this.textures.wheat, roughness: 0.85 });
        } else if (f.type === "wood") {
          mat = new THREE.MeshStandardMaterial({ color: 0x356236, roughness: 0.92 });
        } else if (f.type === "clay") {
          mat = new THREE.MeshStandardMaterial({ color: 0xb85934, roughness: 0.9 });
        } else {
          mat = new THREE.MeshStandardMaterial({ color: 0x5c6878, roughness: 0.72, metalness: 0.35 });
        }

        const base = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 0.36, 28), mat);
        base.scale.set(rx, 1, ry);
        base.receiveShadow = true;
        group.add(base);

        // Hammaddeye özel 3D detaylar
        if (f.type === "wood") {
          const pts = [[-2.6, -0.8], [0, -1.6], [2.5, -0.5], [-1.5, 1.4], [1.7, 1.3]];
          pts.forEach(([ox, oz]) => {
            const tree = this.createPineTree(0.82);
            tree.position.set(ox, 0.18, oz);
            group.add(tree);
          });
        } else if (f.type === "iron") {
          const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c8a9c, roughness: 0.5, metalness: 0.65 });
          [[-2.2, 0, 1.8], [0.4, 0.3, 2.5], [2.4, -0.4, 1.5]].forEach(([ox, oz, h]) => {
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(h * 0.72, 0), rockMat);
            rock.position.set(ox, h * 0.45, oz);
            rock.castShadow = true;
            rock.receiveShadow = true;
            group.add(rock);
          });
        } else if (f.type === "clay") {
          const moundMat = new THREE.MeshStandardMaterial({ color: 0x9c4221, roughness: 0.92 });
          const mound = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.55, rx * 0.72, 0.75, 18), moundMat);
          mound.position.y = 0.45;
          mound.castShadow = true;
          group.add(mound);
        } else if (f.type === "crop") {
          // Altın saman balyaları
          const baleMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.9 });
          [[-2.2, 0.6], [2.1, -0.7]].forEach(([ox, oz]) => {
            const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.1, 12), baleMat);
            bale.rotation.z = Math.PI / 2;
            bale.position.set(ox, 0.75, oz);
            bale.castShadow = true;
            group.add(bale);
          });
        }

        this.scene.add(group);
      }
    }

    buildWallAndGate() {
      const rx = WORLD.wallRx * SCALE + 0.8;
      const ry = WORLD.wallRy * SCALE + 0.8;
      const wallMat = new THREE.MeshStandardMaterial({
        map: this.textures.stone,
        bumpMap: this.textures.stone,
        bumpScale: 0.12,
        roughness: 0.86
      });
      const roofMat = new THREE.MeshStandardMaterial({
        color: 0xa63a1e,
        map: this.textures.roof,
        roughness: 0.72
      });

      // Dairesel 3D Travian Sur Segmentleri + Mazgallar
      const segments = 46;
      for (let i = 0; i < segments; i++) {
        const a1 = (i / segments) * Math.PI * 2;
        const a2 = ((i + 1) / segments) * Math.PI * 2;
        const amid = (a1 + a2) / 2;
        // Güney kapı boşluğu
        if (amid > Math.PI * 0.45 && amid < Math.PI * 0.55) continue;

        const x1 = Math.cos(a1) * rx, z1 = Math.sin(a1) * ry;
        const x2 = Math.cos(a2) * rx, z2 = Math.sin(a2) * ry;
        const len = Math.hypot(x2 - x1, z2 - z1) + 0.35;

        const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 3.2, 1.45), wallMat);
        wall.position.set((x1 + x2) / 2, 1.6, (z1 + z2) / 2);
        wall.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
        wall.castShadow = true;
        wall.receiveShadow = true;
        this.scene.add(wall);

        // Sur mazgal taşı
        if (i % 2 === 0) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.55), wallMat);
          merlon.position.set((x1 + x2) / 2, 3.55, (z1 + z2) / 2);
          merlon.rotation.y = wall.rotation.y;
          merlon.castShadow = true;
          this.scene.add(merlon);
        }
      }

      // 4 Köşe 3D Gözetleme Kulesi
      const towerAngles = [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.22, Math.PI * 1.78];
      towerAngles.forEach((ang) => {
        const tx = Math.cos(ang) * rx;
        const tz = Math.sin(ang) * ry;
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.45, 6.4, 14), wallMat);
        tower.position.set(tx, 3.2, tz);
        tower.castShadow = true;
        tower.receiveShadow = true;
        this.scene.add(tower);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(2.85, 3.2, 14), roofMat);
        cap.position.set(tx, 7.9, tz);
        cap.castShadow = true;
        this.scene.add(cap);
      });

      // Güney Ana Kapısı (2 Kule + Kemerli Çatı)
      const gz = ry;
      [-4.2, 4.2].forEach((gx) => {
        const gt = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.1, 5.8, 12), wallMat);
        gt.position.set(gx, 2.9, gz);
        gt.castShadow = true;
        this.scene.add(gt);

        const gc = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.6, 12), roofMat);
        gc.position.set(gx, 7.0, gz);
        gc.castShadow = true;
        this.scene.add(gc);
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.6, 2.2), wallMat);
      lintel.position.set(0, 4.6, gz);
      lintel.castShadow = true;
      this.scene.add(lintel);

      const gateRoof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.9, 2.8), roofMat);
      gateRoof.position.set(0, 5.8, gz);
      gateRoof.castShadow = true;
      this.scene.add(gateRoof);
    }

    buildRoads() {
      const roadMat = new THREE.MeshStandardMaterial({
        color: 0xe6d6b0,
        roughness: 0.92
      });
      ROAD_EDGES.forEach(([a, b]) => {
        const pa = to3D(WAYPOINTS[a].x, WAYPOINTS[a].y);
        const pb = to3D(WAYPOINTS[b].x, WAYPOINTS[b].y);
        const len = Math.hypot(pb.x - pa.x, pb.z - pa.z);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 2.2), roadMat);
        seg.position.set((pa.x + pb.x) / 2, 0.51, (pa.z + pb.z) / 2);
        seg.rotation.y = -Math.atan2(pb.z - pa.z, pb.x - pa.x);
        seg.receiveShadow = true;
        this.scene.add(seg);
      });
    }

    buildBuildings() {
      const stoneBaseMat = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.9 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.85 });

      BUILDINGS.forEach((b) => {
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const pos = to3D(cx, cy);

        if (b.isPlaza) {
          // Askeri Üs (Rally Point) 3D alanı + dalgalanan kızıl sancak
          const group = new THREE.Group();
          group.position.set(pos.x, 0.5, pos.z);

          const pad = new THREE.Mesh(
            new THREE.CylinderGeometry(6.4, 6.8, 0.25, 28),
            new THREE.MeshStandardMaterial({ color: 0xcab282, roughness: 0.9 })
          );
          pad.receiveShadow = true;
          group.add(pad);

          // Kazık direkleri
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.3, 8), woodMat);
            post.position.set(Math.cos(ang) * 6.0, 0.65, Math.sin(ang) * 4.5);
            post.castShadow = true;
            group.add(post);
          }

          // Sancak direği ve bayrak
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 6.2, 8), woodMat);
          pole.position.y = 3.1;
          pole.castShadow = true;
          group.add(pole);

          this.bannerMesh = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 1.35, 0.12),
            new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
          );
          this.bannerMesh.position.set(1.35, 5.2, 0);
          this.bannerMesh.castShadow = true;
          group.add(this.bannerMesh);

          this.scene.add(group);
          this.registerBuildingLabel(b, pos.x, 7.2, pos.z);
          return;
        }

        const bw = Math.max(6.2, b.w * SCALE * 0.62);
        const bd = Math.max(5.2, b.h * SCALE * 0.62);
        const bh = b.isMainBuilding ? 5.0 : 3.6;

        const group = new THREE.Group();
        group.position.set(pos.x, 0.48, pos.z);

        // Taş temel kaidesi
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.7, 0.7, bd + 0.7), stoneBaseMat);
        plinth.position.y = 0.35;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        group.add(plinth);

        // Ahşap kirişli sıva gövde
        const wallMat = new THREE.MeshStandardMaterial({
          map: this.textures.plaster,
          roughness: 0.85
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), wallMat);
        body.position.y = 0.7 + bh / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // 3D Kiremit Çatı (Piramidal / Kırma Travian Çatı)
        const roofMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(b.roofColor),
          map: this.textures.roof,
          bumpMap: this.textures.roof,
          bumpScale: 0.15,
          roughness: 0.68
        });
        const roofH = b.isMainBuilding ? 4.2 : 3.0;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.82, roofH, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(bw / Math.max(bw, bd), 1, bd / Math.max(bw, bd));
        roof.position.y = 0.7 + bh + roofH / 2 - 0.15;
        roof.castShadow = true;
        roof.receiveShadow = true;
        group.add(roof);

        // Merkez Binası altın alemi
        if (b.isMainBuilding) {
          const finial = new THREE.Mesh(
            new THREE.SphereGeometry(0.55, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 })
          );
          finial.position.y = 0.7 + bh + roofH + 0.15;
          group.add(finial);
        }

        // Taş baca + duman efekti
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), stoneBaseMat);
        chimney.position.set(bw * 0.25, 0.7 + bh + 1.2, -bd * 0.18);
        chimney.castShadow = true;
        group.add(chimney);

        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.35 })
        );
        puff.position.set(pos.x + bw * 0.25, 0.48 + 0.7 + bh + 2.5, pos.z - bd * 0.18);
        puff.userData = { baseY: puff.position.y, phase: Math.random() * 6.28 };
        this.scene.add(puff);
        this.smokePuffs.push(puff);

        // Ahşap kapı (ön yüz)
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.24), woodMat);
        door.position.set(0, 1.8, bd / 2 + 0.06);
        group.add(door);

        // Parlayan Pencereler (gece sıcak sarı ışık yayar)
        const winMat = new THREE.MeshStandardMaterial({
          color: 0x93c5fd,
          emissive: 0xffc857,
          emissiveIntensity: 0.15,
          roughness: 0.25
        });
        this.windowMaterials.push(winMat);
        [-bw * 0.28, bw * 0.28].forEach((wx) => {
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.2), winMat);
          win.position.set(wx, 2.35, bd / 2 + 0.05);
          group.add(win);
        });

        this.scene.add(group);
        this.registerBuildingLabel(b, pos.x, 0.48 + 0.7 + bh + roofH + 1.2, pos.z);
      });
    }

    registerBuildingLabel(b, wx, wy, wz) {
      if (!this.overlay) return;
      const el = document.createElement("div");
      el.className = "lbl-3d-building";
      el.innerHTML = `<span>${b.icon} ${b.name}</span><span class="lbl-3d-lv">1</span>`;
      this.overlay.appendChild(el);
      this.buildingLabels.push({
        building: b,
        el,
        lvEl: el.querySelector(".lbl-3d-lv"),
        pos: new THREE.Vector3(wx, wy, wz)
      });
    }

    createPineTree(scale = 1) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.42, 1.8, 7),
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 })
      );
      trunk.position.y = 0.9;
      trunk.castShadow = true;
      g.add(trunk);

      const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x265934, roughness: 0.88 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x357a43, roughness: 0.85 });

      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.8, 8), leafMat1);
      c1.position.y = 2.6;
      c1.castShadow = true;
      g.add(c1);

      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.4, 8), leafMat2);
      c2.position.y = 4.0;
      c2.castShadow = true;
      g.add(c2);

      const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 8), leafMat2);
      c3.position.y = 5.1;
      c3.castShadow = true;
      g.add(c3);

      g.scale.setScalar(scale);
      return g;
    }

    buildTrees() {
      TREES.forEach((t) => {
        const p = to3D(t.x, t.y);
        const tree = this.createPineTree(t.s * 1.15);
        tree.position.set(p.x, 0, p.z);
        this.scene.add(tree);
      });
    }

    buildTorches() {
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f2612, roughness: 0.9 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      LANTERNS.forEach((l, idx) => {
        const p = to3D(l.x, l.y);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.8, 8), poleMat);
        post.position.set(p.x, 1.8, p.z);
        post.castShadow = true;
        this.scene.add(post);

        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), flameMat);
        flame.position.set(p.x, 3.35, p.z);
        this.scene.add(flame);

        // Performans için 4 ana fenerde gerçek 3D PointLight
        if (idx % 2 === 0) {
          const light = new THREE.PointLight(0xffb347, 0.0, 26, 1.8);
          light.position.set(p.x, 3.8, p.z);
          this.scene.add(light);
          this.torchLights.push(light);
        }
      });
    }

    buildAgents() {
      this.sim.agents.forEach((a) => {
        const group = new THREE.Group();
        const p = to3D(a.x, a.y);
        group.position.set(p.x, 0.52, p.z);

        // 3D Peg-Doll Gövde (Tunik)
        const bodyMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(a.color),
          roughness: 0.55,
          metalness: 0.08
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 1.55, 16), bodyMat);
        body.position.y = 0.85;
        body.castShadow = true;
        body.userData.agentId = a.id;
        group.add(body);
        this.pickables.push(body);

        // Kafa
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.58, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xfde0c8, roughness: 0.6 })
        );
        head.position.y = 2.05;
        head.castShadow = true;
        head.userData.agentId = a.id;
        group.add(head);
        this.pickables.push(head);

        // Saç başlığı
        const hair = new THREE.Mesh(
          new THREE.SphereGeometry(0.61, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: new THREE.Color(a.hairColor), roughness: 0.75 })
        );
        hair.position.y = 2.12;
        group.add(hair);

        // Seçili halka
        const selRing = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.25, 24),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
        );
        selRing.rotation.x = -Math.PI / 2;
        selRing.position.y = 0.08;
        selRing.visible = false;
        group.add(selRing);

        // Evrim / Seviye atlama halkası
        const evoRing = new THREE.Mesh(
          new THREE.RingGeometry(1.15, 1.55, 24),
          new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
        );
        evoRing.rotation.x = -Math.PI / 2;
        evoRing.position.y = 0.12;
        evoRing.visible = false;
        group.add(evoRing);

        this.scene.add(group);
        this.agentMeshes.set(a.id, { group, selRing, evoRing, lastX: p.x, lastZ: p.z });

        // HTML İsim ve Konuşma Balonu
        if (this.overlay) {
          const lbl = document.createElement("div");
          lbl.className = "lbl-3d-agent";
          this.overlay.appendChild(lbl);
          this.agentLabels.set(a.id, lbl);

          const bub = document.createElement("div");
          bub.className = "bubble-3d hidden";
          this.overlay.appendChild(bub);
          this.agentBubbles.set(a.id, bub);
        }
      });
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.viewW = Math.max(1, rect.width);
      this.viewH = Math.max(1, rect.height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(this.viewW, this.viewH, false);
      this.camera.aspect = this.viewW / this.viewH;
      this.camera.updateProjectionMatrix();
    }

    fitToScreen() {
      this.orbit.theta = 0;
      this.orbit.phi = 0.88;
      this.orbit.radius = 78;
      this.orbit.target.set(0, 0, 2);
      this.updateCamera();
    }

    orbitBy(dx, dy) {
      this.orbit.theta -= dx * 0.0065;
      this.orbit.phi = Math.max(0.38, Math.min(1.28, this.orbit.phi - dy * 0.0055));
    }

    panBy(dx, dy) {
      const panSpeed = this.orbit.radius * 0.0016;
      const forwardX = -Math.sin(this.orbit.theta);
      const forwardZ = -Math.cos(this.orbit.theta);
      const rightX = Math.cos(this.orbit.theta);
      const rightZ = -Math.sin(this.orbit.theta);
      this.orbit.target.x -= (rightX * dx + forwardX * dy) * panSpeed;
      this.orbit.target.z -= (rightZ * dx + forwardZ * dy) * panSpeed;
      this.orbit.target.x = Math.max(-55, Math.min(55, this.orbit.target.x));
      this.orbit.target.z = Math.max(-42, Math.min(42, this.orbit.target.z));
    }

    updateCamera() {
      const { theta, phi, radius, target } = this.orbit;
      const sinPhi = Math.sin(phi);
      this.camera.position.set(
        target.x + radius * sinPhi * Math.sin(theta),
        target.y + radius * Math.cos(phi),
        target.z + radius * sinPhi * Math.cos(theta)
      );
      this.camera.lookAt(target);
    }

    hitTestAgent(sx, sy) {
      const ndc = new THREE.Vector2(
        (sx / this.viewW) * 2 - 1,
        -(sy / this.viewH) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.agentId;
        return this.sim.agents.find((a) => a.id === id) || null;
      }
      return null;
    }

    projectToScreen(vec3) {
      const v = vec3.clone().project(this.camera);
      if (v.z > 1) return null;
      return {
        x: (v.x * 0.5 + 0.5) * this.viewW,
        y: (-v.y * 0.5 + 0.5) * this.viewH
      };
    }

    updateLighting() {
      const h = (this.sim.minutesOfDay % 1440) / 60;
      const phase = this.sim.getDayPhase();
      const night = phase.nightAlpha;

      // Güneş gökyüzünde döner
      const sunAngle = ((h - 6) / 14) * Math.PI;
      const sunY = Math.max(12, Math.sin(Math.max(0.1, Math.min(Math.PI - 0.1, sunAngle))) * 78);
      const sunX = Math.cos(sunAngle) * 70;
      this.sunLight.position.set(sunX, sunY, 32);

      // Gün doğumu / Öğle / Gün batımı / Gece renk paleti
      if (h >= 17 && h < 20) {
        this.scene.background.setHex(0xd98a5f);
        this.scene.fog.color.setHex(0xc97b59);
        this.sunLight.color.setHex(0xffb56b);
        this.sunLight.intensity = 1.05;
        this.hemiLight.intensity = 0.55;
      } else if (night > 0.18) {
        this.scene.background.setHex(0x131d36);
        this.scene.fog.color.setHex(0x16223d);
        this.sunLight.color.setHex(0x8ba8e6);
        this.sunLight.intensity = 0.42;
        this.hemiLight.intensity = 0.34;
      } else {
        this.scene.background.setHex(0x8cc9e8);
        this.scene.fog.color.setHex(0x9bd2c5);
        this.sunLight.color.setHex(0xfff5db);
        this.sunLight.intensity = 1.38;
        this.hemiLight.intensity = 0.74;
      }

      const glow = night > 0.08 ? 1.35 : 0.12;
      this.windowMaterials.forEach((m) => (m.emissiveIntensity = glow));
      const torchPow = night > 0.08 ? 2.4 + Math.sin(this.time * 9) * 0.25 : 0;
      this.torchLights.forEach((l) => (l.intensity = torchPow));
    }

    updateHud() {
      const totalLv = this.sim.agents.reduce((s, a) => s + (a.level || 1), 0);
      const rules = (this.sim.playbook && this.sim.playbook.length) || 1;
      const done = this.sim.completedCount || 0;
      const elW = document.getElementById("resWood");
      if (elW) {
        elW.textContent = Math.floor(320 + this.sim.minutesOfDay * 0.8 + totalLv * 25);
        document.getElementById("resClay").textContent = Math.floor(280 + this.sim.minutesOfDay * 0.65 + done * 90);
        document.getElementById("resIron").textContent = Math.floor(210 + rules * 65 + totalLv * 18);
        document.getElementById("resCrop").textContent = Math.floor(450 + done * 250 + totalLv * 40);
      }
    }

    render(dt) {
      this.time += dt;

      if (this.followAgentId) {
        const target = this.sim.agents.find((a) => a.id === this.followAgentId);
        if (target) {
          const p = to3D(target.x, target.y);
          this.orbit.target.x += (p.x - this.orbit.target.x) * Math.min(1, dt * 6);
          this.orbit.target.z += (p.z - this.orbit.target.z) * Math.min(1, dt * 6);
        }
      }

      this.updateCamera();
      this.updateLighting();
      this.updateHud();

      // Sancak ve baca dumanı animasyonu
      if (this.bannerMesh) {
        this.bannerMesh.rotation.y = Math.sin(this.time * 4.5) * 0.28;
      }
      this.smokePuffs.forEach((p) => {
        const t = (this.time * 0.6 + p.userData.phase) % 2.4;
        p.position.y = p.userData.baseY + t * 1.4;
        p.scale.setScalar(0.6 + t * 0.5);
        p.material.opacity = Math.max(0, 0.34 - t * 0.14);
      });

      // 12 3D Ajanı güncelle
      this.sim.agents.forEach((a) => {
        const entry = this.agentMeshes.get(a.id);
        if (!entry) return;
        const p = to3D(a.x, a.y);
        const bob = a.state === "walking" ? Math.abs(Math.sin(a.walkPhase)) * 0.42 : Math.sin(this.time * 2.4 + p.x) * 0.06;

        const dx = p.x - entry.lastX;
        const dz = p.z - entry.lastZ;
        if (Math.hypot(dx, dz) > 0.01) {
          entry.group.rotation.y = Math.atan2(dx, dz);
        }
        entry.lastX = p.x;
        entry.lastZ = p.z;

        entry.group.position.set(p.x, 0.52 + bob, p.z);
        entry.selRing.visible = a.id === this.selectedAgentId;
        entry.evoRing.visible = a.levelUpFlash > 0;
        if (entry.evoRing.visible) {
          const s = 1 + Math.sin(this.time * 12) * 0.18;
          entry.evoRing.scale.set(s, s, 1);
        }

        // İsim etiketi projeksiyonu
        const lbl = this.agentLabels.get(a.id);
        if (lbl) {
          const sp = this.projectToScreen(new THREE.Vector3(p.x, 0.55, p.z));
          if (sp) {
            lbl.style.display = "block";
            lbl.style.left = sp.x + "px";
            lbl.style.top = sp.y + 8 + "px";
            lbl.textContent = `${a.emoji} ${a.name} · L${a.level || 1}`;
            lbl.classList.toggle("selected", a.id === this.selectedAgentId);
          } else {
            lbl.style.display = "none";
          }
        }

        // Konuşma balonu projeksiyonu
        const bub = this.agentBubbles.get(a.id);
        if (bub) {
          if (a.bubbleText && a.bubbleTimer > 0) {
            const sp = this.projectToScreen(new THREE.Vector3(p.x, 3.6 + bob, p.z));
            if (sp) {
              bub.classList.remove("hidden");
              bub.classList.toggle("thought", a.bubbleType === "thought");
              bub.style.left = sp.x + "px";
              bub.style.top = sp.y - 6 + "px";
              bub.textContent = a.bubbleText;
            }
          } else {
            bub.classList.add("hidden");
          }
        }
      });

      // Bina etiketleri + Travian Seviye Rozeti
      this.buildingLabels.forEach((item) => {
        if (!this.showLabels) {
          item.el.style.display = "none";
          return;
        }
        const sp = this.projectToScreen(item.pos);
        if (sp) {
          item.el.style.display = "flex";
          item.el.style.left = sp.x + "px";
          item.el.style.top = sp.y + "px";
          const owner = this.sim.agents.find((a) => a.id === item.building.ownerId);
          item.lvEl.textContent = owner ? owner.level : 1;
        } else {
          item.el.style.display = "none";
        }
      });

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.MedyaKoy.VillageRenderer3D = VillageRenderer3D;
})();
