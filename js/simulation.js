window.MedyaKoy = window.MedyaKoy || {};

(function () {
  const {
    BUILDINGS,
    WAYPOINTS,
    ROAD_EDGES,
    AGENTS_DATA,
    STAGES,
    INITIAL_PROJECTS,
    AUTONOMOUS_TOPICS,
    UPGRADE_PATHS,
    PLAYBOOK_DISCOVERIES,
    LLM
  } = window.MedyaKoy;

  const SAVE_KEY = "medyakoy_village_state_v2";

  // Yol grafiği komşuluk listesi
  const adj = {};
  Object.keys(WAYPOINTS).forEach((k) => (adj[k] = []));
  ROAD_EDGES.forEach(([a, b]) => {
    const wa = WAYPOINTS[a];
    const wb = WAYPOINTS[b];
    const d = Math.hypot(wa.x - wb.x, wa.y - wb.y);
    adj[a].push({ id: b, d });
    adj[b].push({ id: a, d });
  });

  function nearestWaypoint(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const [id, wp] of Object.entries(WAYPOINTS)) {
      const d = Math.hypot(wp.x - x, wp.y - y);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  }

  function findPath(x1, y1, x2, y2) {
    if (Math.hypot(x2 - x1, y2 - y1) < 140) {
      return [{ x: x2, y: y2 }];
    }
    const startId = nearestWaypoint(x1, y1);
    const endId = nearestWaypoint(x2, y2);

    const dist = {};
    const prev = {};
    const visited = new Set();
    Object.keys(WAYPOINTS).forEach((k) => (dist[k] = Infinity));
    dist[startId] = 0;

    while (true) {
      let u = null;
      let minD = Infinity;
      for (const k of Object.keys(WAYPOINTS)) {
        if (!visited.has(k) && dist[k] < minD) {
          minD = dist[k];
          u = k;
        }
      }
      if (!u || u === endId) break;
      visited.add(u);
      for (const edge of adj[u]) {
        const alt = dist[u] + edge.d;
        if (alt < dist[edge.id]) {
          dist[edge.id] = alt;
          prev[edge.id] = u;
        }
      }
    }

    const ids = [];
    let curr = endId;
    while (curr) {
      ids.unshift(curr);
      if (curr === startId) break;
      curr = prev[curr];
    }

    const pts = ids.map((id) => ({ x: WAYPOINTS[id].x, y: WAYPOINTS[id].y }));
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  function getBuilding(id) {
    return BUILDINGS.find((b) => b.id === id) || BUILDINGS[0];
  }

  class VillageSimulation {
    constructor() {
      this.day = 1;
      this.minutesOfDay = 9 * 60;
      this.speed = 1;
      this.paused = false;
      this.autopilot = true; // Onay almadan tam otonom yönetim

      this.projects = INITIAL_PROJECTS.map((p) => ({ ...p }));
      this.completedCount = 0;
      this.deliverables = [];
      this.playbook = [
        {
          author: "Defne",
          rule: "Köy tam otonom çalışır: bir iş biter bitmez yeni konu onay beklenmeden başlatılır.",
          learnedAt: "Gün 1 • 09:00"
        }
      ];
      this.topicCursor = 0;
      this.discoveryCursor = 0;
      this.feed = [];
      this.dialogueCooldown = 3;
      this.autopilotCooldown = 6;
      this.saveTimer = 0;
      this.listeners = new Set();

      this.agents = AGENTS_DATA.map((data, idx) => {
        const home = getBuilding(data.homeId);
        const offsetX = ((idx % 3) - 1) * 18;
        const offsetY = 14 + (idx % 2) * 14;
        return {
          ...data,
          x: home.doorX + offsetX,
          y: home.doorY + offsetY,
          facing: 1,
          walkPhase: Math.random() * Math.PI * 2,
          path: [],
          targetBuildingId: data.homeId,
          currentLocationId: data.homeId,
          state: "working",
          stateTimer: 4 + Math.random() * 7,
          energy: 78 + Math.floor(Math.random() * 20),
          mood: 80 + Math.floor(Math.random() * 18),
          focus: 74 + Math.floor(Math.random() * 22),
          level: 1,
          xp: 15,
          nextXp: 100,
          unlockedSkills: [],
          tasksCompleted: 0,
          levelUpFlash: 0,
          activity: data.idleThoughts[0],
          bubbleText: "",
          bubbleTimer: 0,
          bubbleType: "speech",
          memories: [
            `Gün 1 sabahı ${home.name} mekanında otonom göreve başladı.`
          ],
          chatHistory: [
            {
              sender: "agent",
              text: `Selam! Ben ${data.name} (Lv.1 ${data.role}). Otonom modda senden onay beklemeden işleri yürütüyor ve her işten yeni şeyler öğrenerek kendimi geliştiriyorum!`
            }
          ]
        };
      });

      const restored = this.loadState();
      if (!restored) {
        this.pushFeed("event", "🤖 Tam Otonom Mod AÇIK! 12 ajan sıfır maliyetle ve onay beklemeden iş yönetimine başladı.");
        this.pushFeed("task", `🎬 Aktif iş: "${this.projects[0].title}" (${STAGES[this.projects[0].stageIndex].label})`);
      } else {
        this.pushFeed("evolution", `💾 Kalıcı hafıza yüklendi: Gün ${this.day}, ${this.completedCount} tamamlanan iş, ${this.playbook.length} öğrenilen kural!`);
      }
    }

    onChange(fn) {
      this.listeners.add(fn);
    }

    emit() {
      this.listeners.forEach((fn) => fn());
    }

    saveState() {
      try {
        const snapshot = {
          day: this.day,
          minutesOfDay: this.minutesOfDay,
          autopilot: this.autopilot,
          completedCount: this.completedCount,
          topicCursor: this.topicCursor,
          discoveryCursor: this.discoveryCursor,
          projects: this.projects.slice(0, 12),
          deliverables: this.deliverables.slice(0, 25),
          playbook: this.playbook.slice(0, 30),
          agents: this.agents.map((a) => ({
            id: a.id,
            level: a.level,
            xp: a.xp,
            nextXp: a.nextXp,
            unlockedSkills: a.unlockedSkills,
            tasksCompleted: a.tasksCompleted,
            energy: a.energy,
            mood: a.mood,
            focus: a.focus,
            memories: a.memories.slice(0, 10)
          }))
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
      } catch {
        // ignore quota errors
      }
    }

    loadState() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        const data = JSON.parse(raw);
        if (!data || !Array.isArray(data.agents)) return false;

        this.day = data.day || 1;
        this.minutesOfDay = typeof data.minutesOfDay === "number" ? data.minutesOfDay : 540;
        this.autopilot = data.autopilot !== undefined ? data.autopilot : true;
        this.completedCount = data.completedCount || 0;
        this.topicCursor = data.topicCursor || 0;
        this.discoveryCursor = data.discoveryCursor || 0;
        if (Array.isArray(data.projects) && data.projects.length > 0) this.projects = data.projects;
        if (Array.isArray(data.deliverables)) this.deliverables = data.deliverables;
        if (Array.isArray(data.playbook) && data.playbook.length > 0) this.playbook = data.playbook;

        data.agents.forEach((saved) => {
          const a = this.agents.find((x) => x.id === saved.id);
          if (a) {
            a.level = saved.level || 1;
            a.xp = saved.xp || 0;
            a.nextXp = saved.nextXp || 100;
            a.unlockedSkills = saved.unlockedSkills || [];
            a.tasksCompleted = saved.tasksCompleted || 0;
            a.energy = saved.energy ?? a.energy;
            a.mood = saved.mood ?? a.mood;
            a.focus = saved.focus ?? a.focus;
            if (Array.isArray(saved.memories) && saved.memories.length > 0) a.memories = saved.memories;
          }
        });
        return true;
      } catch {
        return false;
      }
    }

    resetSave() {
      localStorage.removeItem(SAVE_KEY);
      window.location.reload();
    }

    exportStateJSON() {
      this.saveState();
      return localStorage.getItem(SAVE_KEY) || "{}";
    }

    getTimeString() {
      const total = Math.floor(this.minutesOfDay) % 1440;
      const hh = String(Math.floor(total / 60)).padStart(2, "0");
      const mm = String(total % 60).padStart(2, "0");
      return `${hh}:${mm}`;
    }

    getDayPhase() {
      const h = (this.minutesOfDay % 1440) / 60;
      if (h >= 6 && h < 11) return { label: "Sabah", icon: "🌅", nightAlpha: 0 };
      if (h >= 11 && h < 17) return { label: "Öğle", icon: "☀️", nightAlpha: 0 };
      if (h >= 17 && h < 20) return { label: "Akşamüstü", icon: "🌇", nightAlpha: (h - 17) / 6 };
      if (h >= 20 || h < 5) return { label: "Gece", icon: "🌙", nightAlpha: 0.44 };
      return { label: "Şafak", icon: "🌄", nightAlpha: Math.max(0, (6 - h) * 0.44) };
    }

    getActiveProject() {
      return this.projects.find((p) => p.status === "active") || null;
    }

    getLocationName(locId) {
      const b = getBuilding(locId);
      return b ? b.name : "Köy Yolu";
    }

    getVillageAvgLevel() {
      const total = this.agents.reduce((s, a) => s + a.level, 0);
      return (total / this.agents.length).toFixed(1);
    }

    pushFeed(type, text) {
      this.feed.unshift({
        id: Date.now() + Math.random(),
        type,
        time: this.getTimeString(),
        text
      });
      if (this.feed.length > 80) this.feed.pop();
    }

    addMemory(agent, text) {
      agent.memories.unshift(`[G${this.day} ${this.getTimeString()}] ${text}`);
      if (agent.memories.length > 14) agent.memories.pop();
    }

    say(agent, text, duration = 5.5, type = "speech") {
      agent.bubbleText = text;
      agent.bubbleTimer = duration;
      agent.bubbleType = type;
    }

    grantXp(agent, amount, reason) {
      agent.xp += amount;
      while (agent.xp >= agent.nextXp) {
        agent.xp -= agent.nextXp;
        agent.level += 1;
        agent.nextXp = Math.round(agent.nextXp * 1.35);
        agent.levelUpFlash = 4.0;
        agent.mood = 100;
        agent.focus = 100;

        const path = UPGRADE_PATHS[agent.id] || [];
        const newSkill = path[agent.unlockedSkills.length];
        if (newSkill) {
          agent.unlockedSkills.push(newSkill);
          this.say(agent, `🧬 SEVİYE ${agent.level}! Yeni yetenek: ${newSkill}!`, 6.5);
          this.addMemory(agent, `Seviye ${agent.level} oldu ve "${newSkill}" yeteneğini kazandı.`);
          this.pushFeed("evolution", `🧬 ${agent.name} Lv.${agent.level} oldu! Yeni kalıcı yetenek: "${newSkill}"`);
        } else {
          this.say(agent, `🧬 SEVİYE ${agent.level}! Üretim gücüm +%16 arttı!`, 6);
          this.addMemory(agent, `Seviye ${agent.level} oldu (${reason}).`);
          this.pushFeed("evolution", `🧬 ${agent.name} Lv.${agent.level} seviyesine yükseldi!`);
        }
      }
    }

    learnNewPlaybookRule(customAuthor = null, customRule = null) {
      if (customRule) {
        this.playbook.unshift({
          author: customAuthor || "Kurucu",
          rule: customRule,
          learnedAt: `Gün ${this.day} • ${this.getTimeString()}`
        });
        this.pushFeed("evolution", `📖 Yeni kural öğrenildi (${customAuthor || "Kurucu"}): "${customRule}"`);
        return;
      }

      if (this.discoveryCursor < PLAYBOOK_DISCOVERIES.length) {
        const d = PLAYBOOK_DISCOVERIES[this.discoveryCursor++];
        this.playbook.unshift({
          author: d.author,
          rule: d.rule,
          learnedAt: `Gün ${this.day} • ${this.getTimeString()}`
        });
        this.pushFeed("evolution", `📖 ${d.author} yeni bir kural keşfetti: "${d.rule}"`);
      } else {
        const num = this.playbook.length + 1;
        const avg = this.getVillageAvgLevel();
        const rule = `Evrim Döngüsü #${num}: Lv.${avg} ekip optimizasyonu ile aşama geçiş süresi daha da kısaltıldı.`;
        this.playbook.unshift({
          author: "Oğuz",
          rule,
          learnedAt: `Gün ${this.day} • ${this.getTimeString()}`
        });
        this.pushFeed("evolution", `📖 Oğuz yeni optimizasyon ekledi: "${rule}"`);
      }
    }

    sendAgentTo(agent, buildingId, nextState, activityText, customOffset = null) {
      const b = getBuilding(buildingId);
      const ox = customOffset ? customOffset.x : (Math.random() - 0.5) * 44;
      const oy = customOffset ? customOffset.y : 12 + Math.random() * 24;
      const tx = b.doorX + ox;
      const ty = b.doorY + oy;
      agent.path = findPath(agent.x, agent.y, tx, ty);
      agent.targetBuildingId = buildingId;
      agent.pendingState = nextState;
      agent.state = "walking";
      if (activityText) agent.activity = activityText;
    }

    addProject(title, format, note, isAutonomous = false) {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;

      const hasActive = Boolean(this.getActiveProject());
      const proj = {
        id: "proj_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        title: cleanTitle,
        format: format || "YouTube Uzun Video",
        note: note || "",
        stageIndex: 0,
        stageProgress: 0,
        status: !isAutonomous || !hasActive ? "active" : "queued",
        autonomous: isAutonomous,
        createdAt: `Gün ${this.day} • ${this.getTimeString()}`
      };

      if (proj.status === "active" && hasActive) {
        this.getActiveProject().status = "queued";
      }

      this.projects.unshift(proj);
      if (this.projects.length > 16) this.projects.pop();

      const defne = this.agents.find((a) => a.id === "defne");
      const kaan = this.agents.find((a) => a.id === "kaan");
      const oguz = this.agents.find((a) => a.id === "oguz");

      if (proj.status === "active") {
        if (defne) {
          this.say(
            defne,
            isAutonomous
              ? `Onay beklemeden yeni işi başlattık: "${cleanTitle}" 🤖`
              : `Yeni görev alındı! "${cleanTitle}" hemen başlıyor! 🚀`,
            6.5
          );
          this.addMemory(defne, `${isAutonomous ? "Otonom" : "Öncelikli"} iş başlattı: "${cleanTitle}"`);
        }
        if (kaan) {
          this.sendAgentTo(kaan, "kutuphane", "working", `"${cleanTitle}" için trend ve kaynak tarıyor.`);
        }
        if (oguz) {
          this.sendAgentTo(oguz, "otomasyon_atolyesi", "working", `"${cleanTitle}" için yerel otomasyon şablonu kuruyor.`);
        }
      }

      this.pushFeed(
        "event",
        isAutonomous
          ? `🤖 Otonom İş Başlatıldı: "${cleanTitle}" (${proj.format})`
          : `🚀 Yeni İş Eklendi: "${cleanTitle}" (${proj.format})`
      );
      this.saveState();
      this.emit();
    }

    spawnAutonomousProject() {
      const idx = this.topicCursor % AUTONOMOUS_TOPICS.length;
      const cycle = Math.floor(this.topicCursor / AUTONOMOUS_TOPICS.length);
      this.topicCursor += 1;

      const base = AUTONOMOUS_TOPICS[idx];
      const title = cycle === 0 ? base.title : `${base.title} — Bölüm ${cycle + 1}`;
      this.addProject(title, base.format, base.note, true);
    }

    completeActiveProject(proj) {
      proj.status = "done";
      proj.stageIndex = STAGES.length - 1;
      proj.stageProgress = 100;
      proj.completedAt = `Gün ${this.day} • ${this.getTimeString()}`;
      this.completedCount += 1;

      // Kalite ve performans metrikleri (ekibin evrim seviyesi + öğrenilen kurallarla artar!)
      const avgLv = Number(this.getVillageAvgLevel());
      const ruleBonus = Math.min(18, this.playbook.length * 1.8);
      const qualityScore = Math.min(99, Math.round(70 + avgLv * 4.5 + ruleBonus + Math.random() * 6));
      const ctr = (5.8 + avgLv * 0.65 + ruleBonus * 0.1 + Math.random() * 1.2).toFixed(1);
      const retention = Math.min(82, Math.round(48 + avgLv * 3.8 + ruleBonus * 0.5 + Math.random() * 5));
      const metrics = { qualityScore, ctr, retention };

      // Gerçek indirilebilir Markdown çıktı paketi oluştur
      const markdown = LLM.compileDeliverable(proj, this.agents, this.playbook, metrics);
      this.deliverables.unshift({
        id: proj.id,
        title: proj.title,
        format: proj.format,
        completedAt: proj.completedAt,
        metrics,
        markdown
      });
      if (this.deliverables.length > 25) this.deliverables.pop();

      this.pushFeed(
        "task",
        `🎉 OTONOM YAYINLANDI: "${proj.title}" — Kalite: ${qualityScore}/100, CTR: %${ctr} (Çıktı paketi hazır!)`
      );

      // Sürekli Kendini Geliştirme Döngüsü: Tüm ekip XP kazanır + yeni kural keşfedilir
      this.agents.forEach((a) => {
        a.tasksCompleted += 1;
        this.grantXp(a, 28 + Math.floor(Math.random() * 14), `"${proj.title}" yayını tamamlandı`);
      });
      this.learnNewPlaybookRule();

      // Sıradaki projeyi otomatik başlat — kuyruk boşsa ve Otonom Mod açıksa yeni iş bul!
      const nextQ = this.projects.find((p) => p.status === "queued");
      if (nextQ) {
        nextQ.status = "active";
        this.pushFeed("task", `▶️ Onaysız geçiş: Sıradaki iş başlatıldı → "${nextQ.title}"`);
      } else if (this.autopilot) {
        this.spawnAutonomousProject();
      }

      this.saveState();
      this.emit();
    }

    triggerMeeting() {
      this.agents.forEach((agent, i) => {
        const angle = (i / this.agents.length) * Math.PI * 2;
        const r = 72;
        this.sendAgentTo(
          agent,
          "meydan",
          "meeting",
          "Köy Meydanı'nda ekip toplantısına katılıyor.",
          { x: Math.cos(angle) * r, y: Math.sin(angle) * r * 0.72 }
        );
        agent.stateTimer = 12 + Math.random() * 4;
      });
      const defne = this.agents.find((a) => a.id === "defne");
      if (defne) {
        this.say(defne, "Herkes Köy Meydanı'na! Hızlı değerlendirme yapıyoruz! 📣", 6);
      }
      this.pushFeed("event", "📣 Defne tüm 12 ajanı Köy Meydanı'na toplantıya çağırdı.");
      this.emit();
    }

    triggerViralTrend() {
      const topics = [
        "Son Dakika: Açık Kaynak Yerel AI Rekor Kırdı",
        "Tarihi Keşif: Antik Haritada Şaşırtıcı Detay",
        "Algoritma Güncellemesi: 2026 İzlenme Sırları",
        "Viral Akım: 60 Saniyede Hikaye Anlatma Tekniği"
      ];
      const topic = topics[Math.floor(Math.random() * topics.length)];
      this.agents.forEach((a) => {
        a.mood = Math.min(100, a.mood + 12);
        a.focus = Math.min(100, a.focus + 15);
      });
      const kaan = this.agents.find((a) => a.id === "kaan");
      const elif = this.agents.find((a) => a.id === "elif");
      if (kaan) this.say(kaan, `🔥 TREND ALARMI: ${topic}!`, 6.5);
      if (elif) {
        this.sendAgentTo(elif, "meydan", "working", `Viral trend "${topic}" için acil Shorts planlıyor!`);
        this.say(elif, "Hemen ilk Shorts kesitini yetiştiriyorum! ⚡", 6);
      }
      const active = this.getActiveProject();
      if (active) {
        active.stageProgress = Math.min(99, active.stageProgress + 22);
      }
      this.pushFeed("event", `🔥 Viral Trend Patlaması: "${topic}" — Ekip anında adapte oldu!`);
      this.emit();
    }

    triggerCoffeeBreak() {
      this.agents.forEach((agent, i) => {
        const angle = (i / this.agents.length) * Math.PI * 2;
        this.sendAgentTo(
          agent,
          "kahvehane",
          "coffee",
          "Köy Kahvehanesi'nde taze kahve içip ekiple sohbet ediyor.",
          { x: Math.cos(angle) * 58, y: 10 + Math.sin(angle) * 32 }
        );
        agent.stateTimer = 10 + Math.random() * 4;
      });
      const ceren = this.agents.find((a) => a.id === "ceren");
      if (ceren) this.say(ceren, "Kahveler benden! Herkes Kahvehane'ye! ☕", 6);
      this.pushFeed("event", "☕ Köy genelinde kahve molası — ajanlar enerji topluyor.");
      this.emit();
    }

    step(realDt) {
      if (this.paused) return;
      const dt = Math.min(realDt, 0.1) * this.speed;

      this.minutesOfDay += dt * 2.2;
      if (this.minutesOfDay >= 1440) {
        this.minutesOfDay -= 1440;
        this.day += 1;
        this.pushFeed("event", `🌅 Gün ${this.day} başladı! MedyaKöy otonom üretime devam ediyor.`);
      }

      // Periyodik otomatik kayıt
      this.saveTimer += realDt;
      if (this.saveTimer >= 6) {
        this.saveTimer = 0;
        this.saveState();
      }

      // Otonom Mod: Aktif iş yoksa veya kuyruk boşsa kendi kendine iş üretir
      if (this.autopilot) {
        this.autopilotCooldown -= dt;
        if (this.autopilotCooldown <= 0) {
          this.autopilotCooldown = 14;
          const active = this.getActiveProject();
          const queuedCount = this.projects.filter((p) => p.status === "queued").length;
          if (!active) {
            this.spawnAutonomousProject();
          } else if (queuedCount === 0 && active.stageIndex >= 4) {
            // Aktif iş bitmek üzereyken sıradakini şimdiden kuyruğa hazırla
            this.spawnAutonomousProject();
          }
        }
      }

      const activeProj = this.getActiveProject();
      const currentStage = activeProj ? STAGES[activeProj.stageIndex] : null;
      const playbookSpeedMult = 1 + Math.min(0.6, this.playbook.length * 0.035);

      for (const agent of this.agents) {
        if (agent.levelUpFlash > 0) {
          agent.levelUpFlash = Math.max(0, agent.levelUpFlash - realDt);
        }
        if (agent.bubbleTimer > 0) {
          agent.bubbleTimer = Math.max(0, agent.bubbleTimer - dt);
          if (agent.bubbleTimer === 0) agent.bubbleText = "";
        }

        if (agent.state === "walking" && agent.path.length > 0) {
          const target = agent.path[0];
          const dx = target.x - agent.x;
          const dy = target.y - agent.y;
          const dist = Math.hypot(dx, dy);
          const walkSpeed = 92 + (agent.level - 1) * 5;
          if (Math.abs(dx) > 1) agent.facing = dx >= 0 ? 1 : -1;
          agent.walkPhase += dt * 9;

          if (dist <= walkSpeed * dt + 2) {
            agent.x = target.x;
            agent.y = target.y;
            agent.path.shift();
            if (agent.path.length === 0) {
              agent.currentLocationId = agent.targetBuildingId;
              agent.state = agent.pendingState || "working";
              agent.stateTimer = 7 + Math.random() * 8;
            }
          } else {
            agent.x += (dx / dist) * walkSpeed * dt;
            agent.y += (dy / dist) * walkSpeed * dt;
          }
          continue;
        }

        if (agent.state === "coffee") {
          agent.energy = Math.min(100, agent.energy + dt * 6.5);
          agent.mood = Math.min(100, agent.mood + dt * 4.0);
        } else if (agent.state === "working") {
          agent.energy = Math.max(15, agent.energy - dt * 0.75);
          agent.focus = Math.min(100, agent.focus + dt * 0.7);

          if (activeProj && currentStage) {
            const isOwner = currentStage.owners.includes(agent.id);
            const levelMult = 1 + (agent.level - 1) * 0.16;
            const baseRate = isOwner ? 2.6 : 0.35;
            activeProj.stageProgress += dt * baseRate * levelMult * playbookSpeedMult;
          }
        } else if (agent.state === "meeting") {
          agent.mood = Math.min(100, agent.mood + dt * 1.5);
          agent.focus = Math.min(100, agent.focus + dt * 2.0);
        }

        agent.stateTimer -= dt;
        if (agent.stateTimer <= 0) {
          this.decideNextAction(agent, activeProj, currentStage);
        }
      }

      // Aşama tamamlanma kontrolü
      if (activeProj && activeProj.stageProgress >= 100) {
        const finishedStage = STAGES[activeProj.stageIndex];
        // Aşama sahiplerine anında XP ver
        finishedStage.owners.forEach((oid) => {
          const a = this.agents.find((x) => x.id === oid);
          if (a) this.grantXp(a, 18, `${finishedStage.label} aşaması tamamlandı`);
        });

        activeProj.stageProgress = 0;
        activeProj.stageIndex += 1;

        if (activeProj.stageIndex >= STAGES.length) {
          this.completeActiveProject(activeProj);
        } else {
          const nextStage = STAGES[activeProj.stageIndex];
          this.pushFeed(
            "task",
            `✅ "${activeProj.title}" — ${finishedStage.label} bitti → ${nextStage.label} otonom başladı.`
          );
          nextStage.owners.forEach((ownerId) => {
            const a = this.agents.find((ag) => ag.id === ownerId);
            if (a) {
              this.sendAgentTo(
                a,
                a.homeId,
                "working",
                `"${activeProj.title}" için ${nextStage.label} aşamasını otonom yürütüyor.`
              );
              this.say(a, `${nextStage.label} sırası bende! 💪`, 4.5);
              this.addMemory(a, `"${activeProj.title}" projesinde ${nextStage.label} aşamasını devraldı.`);
            }
          });
          this.emit();
        }
      }

      // Otonom ajanlar arası sohbet
      this.dialogueCooldown -= dt;
      if (this.dialogueCooldown <= 0) {
        this.dialogueCooldown = 7 + Math.random() * 6;
        this.tryAutonomousDialogue(activeProj);
      }
    }

    decideNextAction(agent, activeProj, currentStage) {
      if (agent.energy < 34 && agent.currentLocationId !== "kahvehane") {
        this.sendAgentTo(agent, "kahvehane", "coffee", "Enerji tazelemek için Köy Kahvehanesi'ne gidiyor.");
        this.say(agent, "Hızlı bir kahve alıp dönüyorum ☕", 4, "thought");
        return;
      }

      if (activeProj && currentStage && currentStage.owners.includes(agent.id)) {
        if (agent.currentLocationId !== agent.homeId) {
          this.sendAgentTo(
            agent,
            agent.homeId,
            "working",
            `"${activeProj.title}" için ${currentStage.label} aşamasında çalışıyor.`
          );
        } else {
          agent.state = "working";
          agent.stateTimer = 8 + Math.random() * 7;
          agent.activity = `"${activeProj.title}" — ${currentStage.label} üretimi sürüyor (Lv.${agent.level}).`;
          if (Math.random() < 0.45) {
            const t = agent.idleThoughts[Math.floor(Math.random() * agent.idleThoughts.length)];
            this.say(agent, t, 4.5, "thought");
          }
        }
        return;
      }

      const r = Math.random();
      if (r < 0.54) {
        const thought = agent.idleThoughts[Math.floor(Math.random() * agent.idleThoughts.length)];
        if (agent.currentLocationId !== agent.homeId) {
          this.sendAgentTo(agent, agent.homeId, "working", thought);
        } else {
          agent.state = "working";
          agent.activity = thought;
          agent.stateTimer = 8 + Math.random() * 7;
          if (Math.random() < 0.35) this.say(agent, thought, 4.5, "thought");
        }
      } else if (r < 0.8) {
        const dest = Math.random() < 0.55 ? "meydan" : "kahvehane";
        const act =
          dest === "meydan"
            ? "Köy Meydanı'nda yeni stratejiler üzerinde düşünüyor."
            : "Köy Kahvehanesi'nde diğer ajanlarla deneyim paylaşıyor.";
        this.sendAgentTo(agent, dest, dest === "kahvehane" ? "coffee" : "working", act);
      } else {
        const other = this.agents[Math.floor(Math.random() * this.agents.length)];
        if (other && other.id !== agent.id) {
          this.sendAgentTo(
            agent,
            other.homeId,
            "working",
            `${other.name} ile bilgi paylaşımı için ${this.getLocationName(other.homeId)} mekanına gidiyor.`
          );
        } else {
          agent.stateTimer = 6;
        }
      }
    }

    async tryAutonomousDialogue(activeProj) {
      const idleAgents = this.agents.filter((a) => a.state !== "walking" && a.bubbleTimer <= 0);
      if (idleAgents.length < 2) return;

      let pair = null;
      for (let i = 0; i < idleAgents.length; i++) {
        for (let j = i + 1; j < idleAgents.length; j++) {
          const d = Math.hypot(idleAgents[i].x - idleAgents[j].x, idleAgents[i].y - idleAgents[j].y);
          if (d < 220) {
            pair = [idleAgents[i], idleAgents[j]];
            break;
          }
        }
        if (pair) break;
      }

      if (!pair) {
        const a = idleAgents[Math.floor(Math.random() * idleAgents.length)];
        const b = idleAgents.find((x) => x.id !== a.id);
        if (!b) return;
        pair = [a, b];
      }

      const [a, b] = pair;
      const lines = await LLM.generateAgentDialogue(a, b, activeProj, this.playbook);
      this.say(a, lines[0], 5.5, "speech");
      this.addMemory(a, `${b.name} ile konuştu: "${lines[0]}"`);
      this.pushFeed("dialogue", `💬 ${a.name} → ${b.name}: "${lines[0]}"`);

      setTimeout(() => {
        if (!this.paused) {
          this.say(b, lines[1], 5.5, "speech");
          this.addMemory(b, `${a.name}'ye yanıt verdi: "${lines[1]}"`);
          this.pushFeed("dialogue", `💬 ${b.name} → ${a.name}: "${lines[1]}"`);
          this.emit();
        }
      }, 2100);

      this.emit();
    }
  }

  window.MedyaKoy.VillageSimulation = VillageSimulation;
})();
