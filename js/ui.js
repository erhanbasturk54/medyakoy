window.MedyaKoy = window.MedyaKoy || {};

(function () {
  const { STAGES, LLM } = window.MedyaKoy;

  const STATE_LABELS = {
    working: "Çalışıyor",
    walking: "Yolda",
    coffee: "Kahvede",
    meeting: "Toplantıda",
    chatting: "Sohbette"
  };

  class VillageUI {
    constructor(sim, renderer) {
      this.sim = sim;
      this.renderer = renderer;
      this.selectedAgentId = null;
      this.feedFilter = "all";
      this.currentDeliverable = null;

      this.cacheElements();
      this.bindEvents();
      this.refreshSettingsBadge();
      this.refreshAutopilotBtn();
      this.renderAll();

      this.selectAgent("defne", false);
    }

    cacheElements() {
      this.elDayIcon = document.getElementById("dayIcon");
      this.elDayText = document.getElementById("dayText");
      this.elTimeText = document.getElementById("timeText");
      this.elBtnPause = document.getElementById("btnPause");
      this.elBtnAutopilot = document.getElementById("btnAutopilot");
      this.elAutopilotState = document.getElementById("autopilotState");

      this.elAgentList = document.getElementById("agentList");
      this.elPipelineSummary = document.getElementById("pipelineSummary");
      this.elProjectList = document.getElementById("projectList");
      this.elDeliverableList = document.getElementById("deliverableList");
      this.elEvoSummary = document.getElementById("evoSummary");
      this.elPlaybookList = document.getElementById("playbookList");

      this.elBannerTitle = document.getElementById("bannerProjectTitle");
      this.elBannerStage = document.getElementById("bannerProjectStage");

      this.elInspectorEmpty = document.getElementById("inspectorEmpty");
      this.elInspectorBody = document.getElementById("inspectorBody");
      this.elInspAvatar = document.getElementById("inspAvatar");
      this.elInspName = document.getElementById("inspName");
      this.elInspRole = document.getElementById("inspRole");
      this.elInspLoc = document.getElementById("inspLoc");
      this.elBtnFollow = document.getElementById("btnFollowAgent");
      this.elInspXpText = document.getElementById("inspXpText");
      this.elInspXpBar = document.getElementById("inspXpBar");
      this.elInspSkills = document.getElementById("inspSkills");

      this.elEnergyVal = document.getElementById("statEnergyVal");
      this.elEnergyBar = document.getElementById("statEnergyBar");
      this.elMoodVal = document.getElementById("statMoodVal");
      this.elMoodBar = document.getElementById("statMoodBar");
      this.elFocusVal = document.getElementById("statFocusVal");
      this.elFocusBar = document.getElementById("statFocusBar");
      this.elInspActivity = document.getElementById("inspActivity");
      this.elInspTraits = document.getElementById("inspTraits");
      this.elChatMessages = document.getElementById("chatMessages");
      this.elChatForm = document.getElementById("chatForm");
      this.elChatInput = document.getElementById("chatInput");
      this.elInspMemories = document.getElementById("inspMemories");

      this.elFeedFilter = document.getElementById("feedFilter");
      this.elFeedList = document.getElementById("feedList");
      this.elAiModeBadge = document.getElementById("aiModeBadge");
    }

    bindEvents() {
      // Sol panel sekmeleri
      document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
          document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
          btn.classList.add("active");
          document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
        });
      });

      // Hız & Duraklat
      this.elBtnPause.addEventListener("click", () => this.togglePause());
      document.querySelectorAll(".btn-speed").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll(".btn-speed").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.sim.speed = Number(btn.dataset.speed);
        });
      });

      // Tam Otonom Mod aç/kapa
      this.elBtnAutopilot.addEventListener("click", () => {
        this.sim.autopilot = !this.sim.autopilot;
        this.refreshAutopilotBtn();
        this.sim.pushFeed(
          "event",
          this.sim.autopilot
            ? "🤖 Tam Otonom Mod AÇILDI: Ajanlar senden onay beklemeden iş üretip yönetmeye devam edecek."
            : "🖐️ Otonom Mod duraklatıldı: Yeni işleri yalnızca sen eklediğinde başlatacaklar."
        );
        this.sim.saveState();
        this.renderFeed();
      });

      // Köy olayları
      document.getElementById("btnMeeting").addEventListener("click", () => this.sim.triggerMeeting());
      document.getElementById("btnTrend").addEventListener("click", () => this.sim.triggerViralTrend());
      document.getElementById("btnCoffee").addEventListener("click", () => this.sim.triggerCoffeeBreak());

      // Harita butonları
      document.getElementById("btnZoomIn").addEventListener("click", () => {
        this.renderer.cam.zoom = Math.min(1.85, this.renderer.cam.zoom * 1.18);
      });
      document.getElementById("btnZoomOut").addEventListener("click", () => {
        this.renderer.cam.zoom = Math.max(0.42, this.renderer.cam.zoom / 1.18);
      });
      document.getElementById("btnResetCam").addEventListener("click", () => {
        this.renderer.followAgentId = null;
        this.updateFollowBtn();
        this.renderer.fitToScreen();
      });
      document.getElementById("btnToggleLabels").addEventListener("click", () => {
        this.renderer.showLabels = !this.renderer.showLabels;
      });

      // Hafıza indir / sıfırla
      document.getElementById("btnExportSave").addEventListener("click", () => {
        const json = this.sim.exportStateJSON();
        const blob = new Blob([json], { type: "application/json;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `medyakoy-hafiza-gun-${this.sim.day}.json`;
        a.click();
      });

      document.getElementById("btnResetSave").addEventListener("click", () => {
        if (confirm("Köyün tüm öğrenilen kuralları, ajan seviyeleri ve kayıtlı geçmişi sıfırlansın mı?")) {
          this.sim.resetSave();
        }
      });

      // Takip et
      this.elBtnFollow.addEventListener("click", () => {
        if (!this.selectedAgentId) return;
        if (this.renderer.followAgentId === this.selectedAgentId) {
          this.renderer.followAgentId = null;
        } else {
          this.renderer.followAgentId = this.selectedAgentId;
          this.renderer.cam.zoom = Math.max(this.renderer.cam.zoom, 1.05);
        }
        this.updateFollowBtn();
      });

      // Ajanla sohbet (kullanıcı yeni kural da öğretebilir!)
      this.elChatForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = this.elChatInput.value.trim();
        if (!text || !this.selectedAgentId) return;
        const agent = this.sim.agents.find((a) => a.id === this.selectedAgentId);
        if (!agent) return;

        this.elChatInput.value = "";
        agent.chatHistory.push({ sender: "user", text });
        this.renderChat(agent);

        const activeProj = this.sim.getActiveProject();
        const stageLabel = activeProj ? STAGES[activeProj.stageIndex].label : "Otonom Planlama";
        const ctx = {
          locationName: this.sim.getLocationName(agent.currentLocationId),
          activeProject: activeProj,
          stageLabel,
          playbook: this.sim.playbook
        };

        agent.chatHistory.push({ sender: "agent", text: "Düşünüyor..." });
        this.renderChat(agent);

        const reply = await LLM.replyToUser(agent, text, ctx);
        agent.chatHistory[agent.chatHistory.length - 1] = { sender: "agent", text: reply };

        this.sim.say(agent, reply.slice(0, 95), 6.5, "speech");
        this.sim.addMemory(agent, `Kurucu yönlendirmesi: "${text.slice(0, 50)}"`);
        this.sim.pushFeed("dialogue", `🗣️ Sen → ${agent.name}: "${text.slice(0, 60)}"`);

        const lower = text.toLowerCase();
        if (lower.includes("kural") || lower.includes("her zaman") || lower.includes("unutma")) {
          this.sim.learnNewPlaybookRule(`Kurucu → ${agent.name}`, text);
          this.sim.grantXp(agent, 20, "Kurucudan yeni kural öğrendi");
        }
        if (lower.includes("kahve") || lower.includes("mola") || lower.includes("dinlen")) {
          this.sim.sendAgentTo(agent, "kahvehane", "coffee", "Kahve molasına gidiyor.");
        } else if (lower.includes("meydan") || lower.includes("toplantı")) {
          this.sim.sendAgentTo(agent, "meydan", "meeting", "Köy Meydanı'na gidiyor.");
        } else {
          agent.focus = Math.min(100, agent.focus + 12);
          agent.activity = `Yönlendirme uygulanıyor: "${text.slice(0, 48)}"`;
        }

        this.sim.saveState();
        this.renderAll();
      });

      // Akış filtresi
      this.elFeedFilter.addEventListener("change", () => {
        this.feedFilter = this.elFeedFilter.value;
        this.renderFeed();
      });

      // Modallar
      const projectModal = document.getElementById("projectModal");
      const settingsModal = document.getElementById("settingsModal");

      document.getElementById("btnNewProject").addEventListener("click", () => {
        projectModal.classList.remove("hidden");
        document.getElementById("projTitle").focus();
      });

      document.getElementById("btnSettings").addEventListener("click", () => {
        const s = LLM.loadSettings();
        document.getElementById("aiProvider").value = s.provider;
        document.getElementById("ollamaUrl").value = s.ollamaUrl;
        document.getElementById("ollamaModel").value = s.ollamaModel;
        document.getElementById("aiAutoDialogue").checked = Boolean(s.autoDialogue);
        this.toggleOllamaFields(s.provider);
        settingsModal.classList.remove("hidden");
      });

      document.getElementById("aiProvider").addEventListener("change", (e) => {
        this.toggleOllamaFields(e.target.value);
      });

      document.querySelectorAll("[data-close]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.getElementById(btn.dataset.close).classList.add("hidden");
        });
      });

      document.getElementById("projectForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const title = document.getElementById("projTitle").value;
        const format = document.getElementById("projFormat").value;
        const note = document.getElementById("projNote").value;
        this.sim.addProject(title, format, note, false);
        e.target.reset();
        projectModal.classList.add("hidden");
        this.renderAll();
      });

      document.getElementById("settingsForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const settings = {
          provider: document.getElementById("aiProvider").value,
          ollamaUrl: document.getElementById("ollamaUrl").value.trim() || "http://localhost:11434",
          ollamaModel: document.getElementById("ollamaModel").value.trim() || "llama3.2",
          autoDialogue: document.getElementById("aiAutoDialogue").checked
        };
        LLM.saveSettings(settings);
        this.refreshSettingsBadge();
        settingsModal.classList.add("hidden");
      });

      // Çıktı (Deliverable) indir
      document.getElementById("btnDownloadDeliv").addEventListener("click", () => {
        if (!this.currentDeliverable) return;
        const d = this.currentDeliverable;
        const slug = d.title.toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, "-").slice(0, 40);
        const blob = new Blob([d.markdown], { type: "text/markdown;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${slug || "medyakoy-cikti"}.md`;
        a.click();
      });

      // Boşluk tuşu duraklatma
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
          e.preventDefault();
          this.togglePause();
        }
      });
    }

    togglePause() {
      this.sim.paused = !this.sim.paused;
      this.elBtnPause.textContent = this.sim.paused ? "▶️" : "⏸️";
    }

    refreshAutopilotBtn() {
      this.elBtnAutopilot.classList.toggle("active", this.sim.autopilot);
      this.elAutopilotState.textContent = this.sim.autopilot ? "AÇIK" : "KAPALI";
    }

    toggleOllamaFields(provider) {
      document.getElementById("ollamaFields").classList.toggle("hidden", provider !== "ollama");
    }

    refreshSettingsBadge() {
      const s = LLM.loadSettings();
      this.elAiModeBadge.textContent = s.provider === "ollama" ? `Ollama (${s.ollamaModel})` : "Yerel Beyin";
    }

    selectAgent(agentId, centerCamera = true) {
      this.selectedAgentId = agentId;
      this.renderer.selectedAgentId = agentId;
      if (this.renderer.followAgentId && this.renderer.followAgentId !== agentId) {
        this.renderer.followAgentId = null;
      }

      const agent = this.sim.agents.find((a) => a.id === agentId);
      if (agent && centerCamera) {
        this.renderer.cam.x = agent.x;
        this.renderer.cam.y = agent.y;
      }

      this.updateFollowBtn();
      this.renderAgentList();
      this.renderInspector();
    }

    updateFollowBtn() {
      const active = Boolean(this.selectedAgentId && this.renderer.followAgentId === this.selectedAgentId);
      this.elBtnFollow.classList.toggle("active", active);
      this.elBtnFollow.textContent = active ? "🎯 Takipte" : "🎯 Takip Et";
    }

    openDeliverable(deliv) {
      this.currentDeliverable = deliv;
      document.getElementById("delivModalTitle").textContent = `📦 ${deliv.title}`;
      document.getElementById("delivModalContent").textContent = deliv.markdown;
      document.getElementById("deliverableModal").classList.remove("hidden");
    }

    renderAll() {
      this.renderClockAndBanner();
      this.renderAgentList();
      this.renderPipeline();
      this.renderEvolution();
      this.renderInspector();
      this.renderFeed();
    }

    renderClockAndBanner() {
      const phase = this.sim.getDayPhase();
      this.elDayIcon.textContent = phase.icon;
      this.elDayText.textContent = `Gün ${this.sim.day}`;
      this.elTimeText.textContent = this.sim.getTimeString();

      const active = this.sim.getActiveProject();
      if (active) {
        const tag = active.autonomous ? "🤖 " : "";
        this.elBannerTitle.textContent = `${tag}${active.title}`;
        const st = STAGES[active.stageIndex];
        this.elBannerStage.textContent = `${st.label} • %${Math.min(100, Math.floor(active.stageProgress))}`;
      } else {
        this.elBannerTitle.textContent = this.sim.autopilot
          ? "🤖 Ajanlar yeni trend konu seçiyor..."
          : "Otonom mod kapalı — Yeni iş bekleniyor";
        this.elBannerStage.textContent = "Hazır";
      }
    }

    renderAgentList() {
      this.elAgentList.innerHTML = "";
      for (const a of this.sim.agents) {
        const row = document.createElement("div");
        row.className = "agent-row" + (a.id === this.selectedAgentId ? " selected" : "");
        row.innerHTML = `
          <div class="agent-dot" style="background:${a.color}28; border-color:${a.color}">${a.emoji}</div>
          <div class="agent-info">
            <div class="agent-info-top">
              <span class="agent-name">${a.name} <span class="lv-badge">Lv.${a.level}</span></span>
              <span class="agent-state-pill">${STATE_LABELS[a.state] || a.state}</span>
            </div>
            <div class="agent-role-sm">${a.role}</div>
            <div class="agent-task-sm">${a.activity}</div>
          </div>
        `;
        row.addEventListener("click", () => this.selectAgent(a.id, true));
        this.elAgentList.appendChild(row);
      }
    }

    renderPipeline() {
      const activeCount = this.sim.projects.filter((p) => p.status !== "done").length;
      this.elPipelineSummary.innerHTML = `
        <div class="summary-metric"><strong>${this.sim.completedCount}</strong><span>Otonom Tamamlanan</span></div>
        <div class="summary-metric"><strong>${activeCount}</strong><span>Aktif / Kuyrukta</span></div>
      `;

      this.elProjectList.innerHTML = "";
      const visibleProjects = this.sim.projects.filter((p) => p.status !== "done").slice(0, 6);
      for (const p of visibleProjects) {
        const card = document.createElement("div");
        card.className = "project-card" + (p.status === "active" ? " active-proj" : "");
        const overall = Math.round(((p.stageIndex + p.stageProgress / 100) / STAGES.length) * 100);

        const pills = STAGES.map((st, idx) => {
          let cls = "stage-pill";
          if (idx < p.stageIndex) cls += " done";
          else if (idx === p.stageIndex && p.status === "active") cls += " current";
          return `<span class="${cls}">${st.label}</span>`;
        }).join("");

        card.innerHTML = `
          <h4>${p.autonomous ? "🤖 " : ""}${p.title}</h4>
          <div class="project-meta">
            <span>${p.format}</span>
            <span>%${overall}</span>
          </div>
          <div class="stage-pills">${pills}</div>
          <div class="proj-bar"><div class="proj-bar-fill" style="width:${overall}%"></div></div>
        `;
        this.elProjectList.appendChild(card);
      }

      // Tamamlanan çıktılar listesi
      this.elDeliverableList.innerHTML = "";
      if (this.sim.deliverables.length === 0) {
        this.elDeliverableList.innerHTML = `<div style="font-size:11px;color:var(--text-dim);padding:6px;">İlk iş tamamlandığında eksiksiz Markdown üretim paketi burada belirecek (hızı 4x-8x yapıp hemen görebilirsin).</div>`;
      } else {
        for (const d of this.sim.deliverables.slice(0, 12)) {
          const item = document.createElement("div");
          item.className = "deliverable-item";
          item.innerHTML = `
            <h5>📄 ${d.title}</h5>
            <div class="deliverable-meta">
              <span>Kalite: ${d.metrics.qualityScore}/100 • CTR %${d.metrics.ctr}</span>
              <span>İncele →</span>
            </div>
          `;
          item.addEventListener("click", () => this.openDeliverable(d));
          this.elDeliverableList.appendChild(item);
        }
      }
    }

    renderEvolution() {
      const avgLv = this.sim.getVillageAvgLevel();
      const speedBonus = Math.round(Math.min(60, this.sim.playbook.length * 3.5));
      this.elEvoSummary.innerHTML = `
        <div class="summary-metric"><strong>Lv.${avgLv}</strong><span>Ortalama Ekip Seviyesi</span></div>
        <div class="summary-metric"><strong>+%${speedBonus}</strong><span>Öğrenme Hız Bonusu</span></div>
      `;

      this.elPlaybookList.innerHTML = this.sim.playbook
        .slice(0, 18)
        .map(
          (p) =>
            `<li>${p.rule}<span class="playbook-author">🧬 ${p.author} • ${p.learnedAt}</span></li>`
        )
        .join("");
    }

    renderInspector() {
      const agent = this.sim.agents.find((a) => a.id === this.selectedAgentId);
      if (!agent) {
        this.elInspectorEmpty.classList.remove("hidden");
        this.elInspectorBody.classList.add("hidden");
        return;
      }

      this.elInspectorEmpty.classList.add("hidden");
      this.elInspectorBody.classList.remove("hidden");

      this.elInspAvatar.textContent = agent.emoji;
      this.elInspAvatar.style.background = `${agent.color}30`;
      this.elInspAvatar.style.borderColor = agent.color;
      this.elInspName.innerHTML = `${agent.name} <span class="lv-badge">Lv.${agent.level}</span>`;
      this.elInspRole.textContent = agent.role;
      this.elInspLoc.textContent = `📍 ${this.sim.getLocationName(agent.currentLocationId)} (${STATE_LABELS[agent.state] || agent.state})`;

      const xpPct = Math.min(100, Math.round((agent.xp / agent.nextXp) * 100));
      this.elInspXpText.textContent = `${agent.xp} / ${agent.nextXp} XP`;
      this.elInspXpBar.style.width = `${xpPct}%`;
      this.elInspSkills.innerHTML =
        agent.unlockedSkills.length > 0
          ? agent.unlockedSkills.map((s) => `<span class="skill-chip">✨ ${s}</span>`).join("")
          : `<span style="font-size:10px;color:var(--text-dim)">Seviye 2'de ilk özel yeteneğini açacak</span>`;

      const e = Math.round(agent.energy);
      const m = Math.round(agent.mood);
      const f = Math.round(agent.focus);
      this.elEnergyVal.textContent = `${e}%`;
      this.elEnergyBar.style.width = `${e}%`;
      this.elMoodVal.textContent = `${m}%`;
      this.elMoodBar.style.width = `${m}%`;
      this.elFocusVal.textContent = `${f}%`;
      this.elFocusBar.style.width = `${f}%`;

      this.elInspActivity.textContent = agent.activity;
      this.elInspTraits.innerHTML = agent.traits.map((t) => `<span class="trait-chip">${t}</span>`).join("");

      this.renderChat(agent);

      this.elInspMemories.innerHTML = agent.memories
        .slice(0, 6)
        .map((mem) => `<li>${mem}</li>`)
        .join("");
    }

    renderChat(agent) {
      this.elChatMessages.innerHTML = "";
      for (const msg of agent.chatHistory) {
        const div = document.createElement("div");
        div.className = "chat-msg " + msg.sender;
        div.textContent = msg.text;
        this.elChatMessages.appendChild(div);
      }
      this.elChatMessages.scrollTop = this.elChatMessages.scrollHeight;
    }

    renderFeed() {
      const items =
        this.feedFilter === "all"
          ? this.sim.feed
          : this.sim.feed.filter((f) => f.type === this.feedFilter);

      this.elFeedList.innerHTML = items
        .slice(0, 40)
        .map(
          (item) =>
            `<div class="feed-item ${item.type}"><span class="feed-time">${item.time}</span>${item.text}</div>`
        )
        .join("");
    }
  }

  window.MedyaKoy.VillageUI = VillageUI;
})();
