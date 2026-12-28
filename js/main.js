(function () {
  const { VillageSimulation, VillageRenderer, VillageUI } = window.MedyaKoy;

  const canvas = document.getElementById("villageCanvas");
  const sim = new VillageSimulation();
  const renderer = new VillageRenderer(canvas, sim);
  const ui = new VillageUI(sim, renderer);

  sim.onChange(() => {
    ui.renderAll();
  });

  // Canvas sürükleme, yakınlaştırma ve tıklama etkileşimleri
  let isDragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragMoved = true;
      renderer.followAgentId = null;
      ui.updateFollowBtn();
    }
    renderer.cam.x -= dx / renderer.cam.zoom;
    renderer.cam.y -= dy / renderer.cam.zoom;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  canvas.addEventListener("pointerup", (e) => {
    isDragging = false;
    if (!dragMoved) {
      const rect = canvas.getBoundingClientRect();
      const hit = renderer.hitTestAgent(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        ui.selectAgent(hit.id, false);
      }
    }
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      renderer.cam.zoom = Math.max(0.42, Math.min(1.85, renderer.cam.zoom * factor));
    },
    { passive: false }
  );

  window.addEventListener("resize", () => {
    renderer.resize();
  });

  // Ana oyun / simülasyon döngüsü
  let lastTs = performance.now();
  let uiTimer = 0;

  function loop(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.1);
    lastTs = now;

    sim.step(dt);
    renderer.render(dt);

    // UI'ı saniyede ~2.5 kez tazele (akıcı ve hafif)
    uiTimer += dt;
    if (uiTimer >= 0.4) {
      uiTimer = 0;
      ui.renderClockAndBanner();
      ui.renderAgentList();
      ui.renderPipeline();
      // Sohbet kutusunun scroll'unu bozmamak için inspector istatistiklerini güncelle
      if (ui.selectedAgentId) {
        const a = sim.agents.find((x) => x.id === ui.selectedAgentId);
        if (a) {
          ui.elEnergyVal.textContent = `${Math.round(a.energy)}%`;
          ui.elEnergyBar.style.width = `${Math.round(a.energy)}%`;
          ui.elMoodVal.textContent = `${Math.round(a.mood)}%`;
          ui.elMoodBar.style.width = `${Math.round(a.mood)}%`;
          ui.elFocusVal.textContent = `${Math.round(a.focus)}%`;
          ui.elFocusBar.style.width = `${Math.round(a.focus)}%`;
          ui.elInspActivity.textContent = a.activity;
        }
      }
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
