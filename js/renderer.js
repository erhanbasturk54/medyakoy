window.MedyaKoy = window.MedyaKoy || {};

(function () {
  const { WORLD, BUILDINGS, RESOURCE_FIELDS, WAYPOINTS, ROAD_EDGES, TREES, LANTERNS } = window.MedyaKoy;

  function roundRect(ctx, x, y, w, h, r) {
    const cr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.lineTo(x + w - cr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
    ctx.lineTo(x + w, y + h - cr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
    ctx.lineTo(x + cr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
    ctx.lineTo(x, y + cr);
    ctx.quadraticCurveTo(x, y, x + cr, y);
    ctx.closePath();
  }

  class VillageRenderer {
    constructor(canvas, sim) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.sim = sim;

      this.cam = {
        x: WORLD.centerX || WORLD.width / 2,
        y: WORLD.centerY || WORLD.height / 2,
        zoom: 0.76
      };
      this.showLabels = true;
      this.selectedAgentId = null;
      this.followAgentId = null;
      this.time = 0;

      this.resize();
      this.fitToScreen();
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      this.viewW = rect.width;
      this.viewH = rect.height;
      this.dpr = dpr;
    }

    fitToScreen() {
      const zx = (this.viewW - 24) / WORLD.width;
      const zy = (this.viewH - 24) / WORLD.height;
      this.cam.zoom = Math.max(0.42, Math.min(1.08, Math.min(zx, zy)));
      this.cam.x = WORLD.width / 2;
      this.cam.y = WORLD.height / 2;
    }

    screenToWorld(sx, sy) {
      return {
        x: (sx - this.viewW / 2) / this.cam.zoom + this.cam.x,
        y: (sy - this.viewH / 2) / this.cam.zoom + this.cam.y
      };
    }

    hitTestAgent(sx, sy) {
      const p = this.screenToWorld(sx, sy);
      let closest = null;
      let bestDist = 28;
      for (const a of this.sim.agents) {
        const d = Math.hypot(a.x - p.x, a.y - 10 - p.y);
        if (d < bestDist) {
          bestDist = d;
          closest = a;
        }
      }
      return closest;
    }

    render(dt) {
      this.time += dt;

      if (this.followAgentId) {
        const target = this.sim.agents.find((a) => a.id === this.followAgentId);
        if (target) {
          this.cam.x += (target.x - this.cam.x) * Math.min(1, dt * 6);
          this.cam.y += (target.y - this.cam.y) * Math.min(1, dt * 6);
        }
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Harita dışı Travian koyu yeşili
      ctx.fillStyle = "#3a5a32";
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // Dünya kamera dönüşümü
      ctx.translate(this.viewW / 2, this.viewH / 2);
      ctx.scale(this.cam.zoom, this.cam.zoom);
      ctx.translate(-this.cam.x, -this.cam.y);

      const phase = this.sim.getDayPhase();

      this.drawCountryside(ctx);
      this.drawResourceFields(ctx);
      this.drawTravianWallAndCourtyard(ctx);
      this.drawRoads(ctx);
      this.drawRallyPoint(ctx);

      // Binalar, ağaçlar ve 12 ajanı Y eksenine göre sırala
      const drawables = [];
      BUILDINGS.forEach((b) => {
        if (!b.isPlaza) {
          drawables.push({ y: b.y + b.h, draw: () => this.drawTravianBuilding(ctx, b, phase.nightAlpha) });
        }
      });
      TREES.forEach((t) => {
        drawables.push({ y: t.y + 18, draw: () => this.drawTree(ctx, t) });
      });
      this.sim.agents.forEach((a) => {
        drawables.push({ y: a.y + 8, draw: () => this.drawAgent(ctx, a) });
      });

      drawables.sort((a, b) => a.y - b.y);
      drawables.forEach((item) => item.draw());

      this.drawSouthGate(ctx);
      this.drawLanterns(ctx, phase.nightAlpha);

      // Konuşma ve düşünce baloncukları en üstte
      this.sim.agents.forEach((a) => {
        if (a.bubbleText && a.bubbleTimer > 0) {
          this.drawBubble(ctx, a);
        }
      });

      // Gece/Akşamüstü atmosfer filtresi + meşale ışıkları
      if (phase.nightAlpha > 0.01) {
        ctx.fillStyle = `rgba(12, 18, 38, ${phase.nightAlpha})`;
        ctx.fillRect(-200, -200, WORLD.width + 400, WORLD.height + 400);

        LANTERNS.forEach((l) => {
          const grad = ctx.createRadialGradient(l.x, l.y - 16, 4, l.x, l.y - 16, 105);
          grad.addColorStop(0, `rgba(255, 200, 90, ${phase.nightAlpha * 0.95})`);
          grad.addColorStop(1, "rgba(255, 160, 50, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(l.x, l.y - 16, 105, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.restore();

      // Ekran sabit Travian 4-Hammadde Çubuğu (Sol Üst)
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawTravianResourceHud(ctx);
      ctx.restore();
    }

    drawCountryside(ctx) {
      const grad = ctx.createRadialGradient(
        WORLD.centerX, WORLD.centerY, 260,
        WORLD.centerX, WORLD.centerY, 960
      );
      grad.addColorStop(0, "#7ab04e");
      grad.addColorStop(0.55, "#5f9341");
      grad.addColorStop(1, "#446e31");
      ctx.fillStyle = grad;
      roundRect(ctx, 16, 16, WORLD.width - 32, WORLD.height - 32, 30);
      ctx.fill();

      // Güney kapısından dışarı uzanan ana kervan yolu
      ctx.fillStyle = "#c8b082";
      ctx.beginPath();
      ctx.moveTo(WORLD.centerX - 38, WORLD.centerY + WORLD.wallRy - 10);
      ctx.lineTo(WORLD.centerX + 38, WORLD.centerY + WORLD.wallRy - 10);
      ctx.lineTo(WORLD.centerX + 58, WORLD.height - 16);
      ctx.lineTo(WORLD.centerX - 58, WORLD.height - 16);
      ctx.closePath();
      ctx.fill();
    }

    drawResourceFields(ctx) {
      if (!RESOURCE_FIELDS) return;
      const avgLv = Math.floor(Number(this.sim.getVillageAvgLevel ? this.sim.getVillageAvgLevel() : 1));

      for (const f of RESOURCE_FIELDS) {
        ctx.save();
        ctx.translate(f.x, f.y);

        // Tarla gölgesi
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.ellipse(4, 6, f.rx, f.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        if (f.type === "crop") {
          // Altın Buğday Tarlası
          ctx.fillStyle = "#e0a82e";
          ctx.strokeStyle = "#92610c";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, f.rx, f.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Buğday sürüm çizgileri
          ctx.strokeStyle = "rgba(254, 240, 138, 0.55)";
          ctx.lineWidth = 2;
          for (let row = -32; row <= 32; row += 12) {
            ctx.beginPath();
            ctx.moveTo(-f.rx * 0.72, row);
            ctx.quadraticCurveTo(0, row + Math.sin(this.time * 2 + row) * 3, f.rx * 0.72, row);
            ctx.stroke();
          }
        } else if (f.type === "wood") {
          // Oduncu Ormanı
          ctx.fillStyle = "#3b6e3c";
          ctx.strokeStyle = "#204422";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, f.rx, f.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const spots = [[-36, -8], [0, -16], [35, -6], [-20, 14], [22, 14]];
          spots.forEach(([sx, sy]) => {
            ctx.fillStyle = "#1f4e2a";
            ctx.beginPath();
            ctx.arc(sx, sy, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#2f733e";
            ctx.beginPath();
            ctx.arc(sx - 3, sy - 4, 12, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (f.type === "clay") {
          // Tuğla / Kil Ocağı
          ctx.fillStyle = "#c4623b";
          ctx.strokeStyle = "#7c3219";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, f.rx, f.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#9e4324";
          ctx.beginPath();
          ctx.ellipse(4, 4, f.rx * 0.62, f.ry * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Demir Madeni
          ctx.fillStyle = "#64748b";
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, f.rx, f.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#94a3b8";
          ctx.beginPath();
          ctx.moveTo(-36, 14);
          ctx.lineTo(-10, -24);
          ctx.lineTo(18, -14);
          ctx.lineTo(36, 16);
          ctx.closePath();
          ctx.fill();
        }

        // İkonik Travian Hammadde Seviye Dairesi
        const displayLv = f.lv + Math.max(0, avgLv - 1);
        this.drawTravianLevelCircle(ctx, 0, 0, displayLv, f.icon);

        ctx.restore();
      }
    }

    drawTravianLevelCircle(ctx, x, y, level, emoji = "") {
      ctx.save();
      // Dış altın halka
      ctx.fillStyle = "#fef9c3";
      ctx.strokeStyle = "#a16207";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#451a03";
      ctx.font = "800 13px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(level), x, y + 0.5);

      if (emoji) {
        ctx.font = "13px 'Segoe UI Emoji', sans-serif";
        ctx.fillText(emoji, x + 22, y - 12);
      }
      ctx.restore();
    }

    drawTravianWallAndCourtyard(ctx) {
      const cx = WORLD.centerX;
      const cy = WORLD.centerY;
      const rx = WORLD.wallRx;
      const ry = WORLD.wallRy;

      ctx.save();

      // 1. Dış Hendek / Toprak Siper Gölgesi
      ctx.fillStyle = "rgba(38, 52, 24, 0.45)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, rx + 34, ry + 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Dış Taş / Ahşap Travian Suru
      const wallGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      wallGrad.addColorStop(0, "#a8987e");
      wallGrad.addColorStop(0.5, "#8d7c63");
      wallGrad.addColorStop(1, "#6f604b");
      ctx.fillStyle = wallGrad;
      ctx.strokeStyle = "#4b3e2e";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx + 18, ry + 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sur mazgalları (dairesel taş bloklar)
      const count = 48;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        // Güney kapısı boşluğu
        if (ang > Math.PI * 0.44 && ang < Math.PI * 0.56) continue;
        const bx = cx + Math.cos(ang) * (rx + 9);
        const by = cy + Math.sin(ang) * (ry + 8);
        ctx.fillStyle = i % 2 === 0 ? "#c8bba3" : "#9c8d75";
        ctx.strokeStyle = "#4b3e2e";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 3. Köy İçi Sıcak Travian Avlusu (Kum/Toprak Zemin)
      const innerGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, rx);
      innerGrad.addColorStop(0, "#e5d3a8");
      innerGrad.addColorStop(0.7, "#d6be8c");
      innerGrad.addColorStop(1, "#bfa574");
      ctx.fillStyle = innerGrad;
      ctx.strokeStyle = "#786244";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 4 Köşe Gözetleme Kulesi
      const towerAngles = [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.22, Math.PI * 1.78];
      towerAngles.forEach((ang) => {
        const tx = cx + Math.cos(ang) * (rx + 10);
        const ty = cy + Math.sin(ang) * (ry + 8);
        ctx.fillStyle = "#85745d";
        ctx.strokeStyle = "#3f3222";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(tx, ty, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#b45309";
        ctx.beginPath();
        ctx.arc(tx, ty - 2, 13, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    drawSouthGate(ctx) {
      const gx = WORLD.centerX;
      const gy = WORLD.centerY + WORLD.wallRy + 4;
      ctx.save();
      // İki taş kule + ahşap kemer kapı
      ctx.fillStyle = "#7c6b54";
      ctx.strokeStyle = "#3f3222";
      ctx.lineWidth = 2.5;
      roundRect(ctx, gx - 58, gy - 26, 26, 44, 5);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, gx + 32, gy - 26, 26, 44, 5);
      ctx.fill();
      ctx.stroke();

      // Kapı çatısı
      ctx.fillStyle = "#9a3412";
      roundRect(ctx, gx - 48, gy - 34, 96, 18, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fef3c7";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MEDYAKÖY KAPISI", gx, gy - 22);
      ctx.restore();
    }

    drawRoads(ctx) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.strokeStyle = "rgba(120, 96, 62, 0.45)";
      ctx.lineWidth = 34;
      ROAD_EDGES.forEach(([a, b]) => {
        const wa = WAYPOINTS[a];
        const wb = WAYPOINTS[b];
        ctx.beginPath();
        ctx.moveTo(wa.x, wa.y);
        ctx.lineTo(wb.x, wb.y);
        ctx.stroke();
      });

      ctx.strokeStyle = "#ece0c2";
      ctx.lineWidth = 24;
      ROAD_EDGES.forEach(([a, b]) => {
        const wa = WAYPOINTS[a];
        const wb = WAYPOINTS[b];
        ctx.beginPath();
        ctx.moveTo(wa.x, wa.y);
        ctx.lineTo(wb.x, wb.y);
        ctx.stroke();
      });
      ctx.restore();
    }

    drawRallyPoint(ctx) {
      const plaza = BUILDINGS.find((b) => b.isPlaza);
      if (!plaza) return;
      const cx = plaza.x + plaza.w / 2;
      const cy = plaza.y + plaza.h / 2;

      ctx.save();
      // Travian Askeri Üs (Rally Point) yarım ay taş/ahşap alanı
      ctx.fillStyle = "#c9b386";
      ctx.strokeStyle = "#856a41";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, plaza.w / 2, plaza.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Kazık çit direkleri
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const px = cx + Math.cos(ang) * (plaza.w / 2 - 4);
        const py = cy + Math.sin(ang) * (plaza.h / 2 - 4);
        ctx.fillStyle = "#6b4423";
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dalgalanan Travian Sancağı
      const wave = Math.sin(this.time * 4) * 5;
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 16);
      ctx.lineTo(cx, cy - 30);
      ctx.stroke();

      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 30);
      ctx.quadraticCurveTo(cx + 16, cy - 26 + wave, cx + 32, cy - 20);
      ctx.lineTo(cx, cy - 10);
      ctx.closePath();
      ctx.fill();

      if (this.showLabels) {
        this.drawLabelPill(ctx, cx, plaza.y + plaza.h + 12, `${plaza.icon} ${plaza.name}`);
      }
      ctx.restore();
    }

    drawTravianBuilding(ctx, b, nightAlpha) {
      ctx.save();

      // Bina zemin inşaat alanı gölgesi (Travian oval bina slotu)
      ctx.fillStyle = "rgba(80, 58, 30, 0.25)";
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, b.y + b.h - 2, b.w * 0.56, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ahşap kirişli sıva duvar (Travian ortaçağ mimarisi)
      const wallY = b.y + 38;
      const wallH = b.h - 38;
      ctx.fillStyle = b.wallColor;
      ctx.strokeStyle = "#5c3d22";
      ctx.lineWidth = 2.2;
      roundRect(ctx, b.x + 6, wallY, b.w - 12, wallH, 6);
      ctx.fill();
      ctx.stroke();

      // Koyu ahşap dikey & yatay kirişler
      ctx.strokeStyle = "rgba(92, 61, 34, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x + 6, wallY + wallH * 0.48);
      ctx.lineTo(b.x + b.w - 6, wallY + wallH * 0.48);
      ctx.moveTo(b.x + b.w * 0.28, wallY);
      ctx.lineTo(b.x + b.w * 0.28, wallY + wallH);
      ctx.moveTo(b.x + b.w * 0.72, wallY);
      ctx.lineTo(b.x + b.w * 0.72, wallY + wallH);
      ctx.stroke();

      // Kiremit / Terracotta Çatı
      ctx.fillStyle = b.roofColor;
      ctx.beginPath();
      ctx.moveTo(b.x - 6, wallY + 8);
      ctx.lineTo(b.x + b.w / 2, b.y - (b.isMainBuilding ? 14 : 2));
      ctx.lineTo(b.x + b.w + 6, wallY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#3f1d0b";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Merkez Binası için altın taç / alem
      if (b.isMainBuilding) {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(b.x + b.w / 2, b.y - 16, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Kemerli ahşap kapı
      const doorW = 26;
      const doorH = 34;
      const dx = b.x + b.w / 2 - doorW / 2;
      const dy = b.y + b.h - doorH;
      ctx.fillStyle = "#5c3417";
      roundRect(ctx, dx, dy, doorW, doorH, 8);
      ctx.fill();

      // Pencereler
      const winColor = nightAlpha > 0.12 ? "#fde047" : "#93c5fd";
      [b.x + 22, b.x + b.w - 46].forEach((wx) => {
        ctx.fillStyle = winColor;
        roundRect(ctx, wx, wallY + 14, 24, 22, 4);
        ctx.fill();
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      });

      // İkonik Travian Bina Seviye Dairesi (oturan ajanın seviyesine bağlı!)
      const owner = this.sim.agents.find((a) => a.id === b.ownerId);
      const bLv = owner ? owner.level : 1;
      this.drawTravianLevelCircle(ctx, b.x + b.w - 10, b.y + 18, bLv);

      // Bina tabelası
      if (this.showLabels) {
        this.drawLabelPill(ctx, b.x + b.w / 2, b.y - (b.isMainBuilding ? 26 : 12), `${b.icon} ${b.name}`);
      }

      ctx.restore();
    }

    drawTravianResourceHud(ctx) {
      // Klasik Travian üst parşömen 4-hammadde barı
      const totalLv = this.sim.agents.reduce((s, a) => s + (a.level || 1), 0);
      const rules = (this.sim.playbook && this.sim.playbook.length) || 1;
      const done = this.sim.completedCount || 0;

      const wood = Math.floor(320 + this.sim.minutesOfDay * 0.8 + totalLv * 25);
      const clay = Math.floor(280 + this.sim.minutesOfDay * 0.65 + done * 90);
      const iron = Math.floor(210 + rules * 65 + totalLv * 18);
      const crop = Math.floor(450 + done * 250 + totalLv * 40);

      const items = [
        { icon: "🪵", label: "İçerik", val: wood },
        { icon: "🧱", label: "Tasarım", val: clay },
        { icon: "⛏️", label: "Otomasyon", val: iron },
        { icon: "🌾", label: "Gelir", val: crop }
      ];

      const x0 = 14;
      const y0 = 14;
      const w = 365;
      const h = 34;

      ctx.fillStyle = "rgba(42, 30, 18, 0.88)";
      roundRect(ctx, x0, y0, w, h, 999);
      ctx.fill();
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = "700 11.5px 'Segoe UI', system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      items.forEach((it, idx) => {
        const ix = x0 + 14 + idx * 88;
        ctx.fillStyle = "#fef3c7";
        ctx.fillText(`${it.icon} ${it.val}`, ix, y0 + h / 2 + 0.5);
      });
    }

    drawLabelPill(ctx, cx, cy, text) {
      ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
      const w = ctx.measureText(text).width + 16;
      const h = 20;
      ctx.fillStyle = "rgba(38, 25, 14, 0.86)";
      roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 999);
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#fef3c7";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, cx, cy + 0.5);
    }

    drawTree(ctx, t) {
      const sway = Math.sin(this.time * 1.4 + t.x * 0.02) * 2;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(t.s, t.s);

      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath();
      ctx.ellipse(4, 18, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#6b4423";
      roundRect(ctx, -4, 0, 8, 19, 3);
      ctx.fill();

      ctx.fillStyle = "#235334";
      ctx.beginPath();
      ctx.arc(sway * 0.6, -6, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2f7044";
      ctx.beginPath();
      ctx.arc(-7 + sway * 0.8, -11, 14, 0, Math.PI * 2);
      ctx.arc(8 + sway * 0.8, -10, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#488f54";
      ctx.beginPath();
      ctx.arc(sway, -18, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawLanterns(ctx, nightAlpha) {
      LANTERNS.forEach((l) => {
        ctx.save();
        ctx.fillStyle = "#451a03";
        ctx.fillRect(l.x - 2, l.y - 18, 4, 20);
        ctx.fillStyle = nightAlpha > 0.1 ? "#fde047" : "#f59e0b";
        ctx.beginPath();
        ctx.arc(l.x, l.y - 20, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    drawAgent(ctx, a) {
      const isSelected = a.id === this.selectedAgentId;
      const isWalking = a.state === "walking";
      const bob = isWalking ? Math.abs(Math.sin(a.walkPhase)) * 4.5 : Math.sin(this.time * 2.5 + a.x) * 1.1;

      ctx.save();
      ctx.translate(a.x, a.y);

      if (isSelected) {
        const pulse = 1 + Math.sin(this.time * 6) * 0.1;
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 3, 20 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (a.levelUpFlash > 0) {
        const glowR = 26 + Math.sin(this.time * 12) * 5;
        ctx.strokeStyle = "rgba(52, 211, 153, 0.9)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -14, glowR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 4, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, -bob);

      ctx.fillStyle = a.color;
      roundRect(ctx, -10, -14, 20, 17, 7);
      ctx.fill();
      ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = "#fde4cf";
      ctx.beginPath();
      ctx.arc(0, -23, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = a.hairColor;
      ctx.beginPath();
      ctx.arc(0, -26, 11, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      const ex = a.facing * 2.2;
      ctx.beginPath();
      ctx.arc(-3.2 + ex, -22, 1.5, 0, Math.PI * 2);
      ctx.arc(3.2 + ex, -22, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "12px 'Segoe UI Emoji', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(a.emoji, 13, -31);

      ctx.restore();

      ctx.save();
      ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
      const label = `${a.name} · L${a.level || 1}`;
      const nw = ctx.measureText(label).width + 12;
      ctx.fillStyle = isSelected ? "#f59e0b" : "rgba(38, 25, 14, 0.85)";
      roundRect(ctx, a.x - nw / 2, a.y + 8, nw, 17, 999);
      ctx.fill();
      ctx.fillStyle = isSelected ? "#111827" : "#fef3c7";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, a.x, a.y + 16.8);
      ctx.restore();
    }

    drawBubble(ctx, a) {
      ctx.save();
      ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";

      const maxW = 195;
      const words = a.bubbleText.split(" ");
      const lines = [];
      let line = "";
      for (const w of words) {
        const test = line ? line + " " + w : w;
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line);
          line = w;
          if (lines.length === 2) break;
        } else {
          line = test;
        }
      }
      if (line && lines.length < 3) lines.push(line);
      if (lines.length === 3) lines[2] = lines[2].slice(0, 26) + "…";

      const textW = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const padX = 10;
      const padY = 6;
      const lineH = 14;
      const bw = textW + padX * 2;
      const bh = lines.length * lineH + padY * 2;
      const bx = a.x - bw / 2;
      const by = a.y - 48 - bh;

      ctx.fillStyle = a.bubbleType === "thought" ? "rgba(254, 249, 195, 0.96)" : "rgba(255, 255, 255, 0.97)";
      ctx.strokeStyle = a.bubbleType === "thought" ? "#b45309" : a.color;
      ctx.lineWidth = 2;
      roundRect(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(a.x - 5, by + bh);
      ctx.lineTo(a.x, by + bh + 6);
      ctx.lineTo(a.x + 5, by + bh);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#1c1917";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      lines.forEach((l, i) => {
        ctx.fillText(l, bx + padX, by + padY + i * lineH);
      });

      ctx.restore();
    }
  }

  window.MedyaKoy.VillageRenderer = VillageRenderer;
})();
