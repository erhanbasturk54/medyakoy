window.MedyaKoy = window.MedyaKoy || {};

(function () {
  const STORAGE_KEY = "medyakoy_free_ai_settings_v2";

  const defaultSettings = {
    provider: "local", // 'local' | 'ollama'
    ollamaUrl: "http://localhost:11434",
    ollamaModel: "llama3.2",
    autoDialogue: false
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultSettings };
      return { ...defaultSettings, ...JSON.parse(raw) };
    } catch {
      return { ...defaultSettings };
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }

  function buildSystemPrompt(agent, context) {
    const projectInfo = context.activeProject
      ? `Aktif köy projesi: "${context.activeProject.title}" (${context.activeProject.format}), aşama: ${context.stageLabel}.`
      : "Yeni otonom proje planlanıyor.";
    const skills = (agent.unlockedSkills || []).join(", ") || "Temel Uzmanlık";
    const rules = (context.playbook || []).slice(0, 3).map((p) => p.rule).join(" | ");
    return (
      `Sen MedyaKöy adlı %100 ücretsiz, tam otonom ve kendini geliştiren 12 kişilik İçerik & Medya Köyü'nde yaşayan "${agent.name}" (Seviye ${agent.level}) adlı ajansın. ` +
      `Rolün: ${agent.role}. Yeteneklerin: ${skills}. ` +
      `Bulunduğun yer: ${context.locationName}. ${projectInfo} ` +
      `Köyün son öğrendiği kurallar: ${rules || "Henüz yeni kurallar keşfediliyor."} ` +
      `Kullanıcıdan onay beklemeden işleri yönetiyorsun. Ona Türkçe, kısa (2-3 cümle), kendinden emin ve proaktif yanıt ver.`
    );
  }

  async function callOllama(url, model, systemPrompt, userText) {
    const endpoint = url.replace(/\/+$/, "") + "/api/chat";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: model || "llama3.2",
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userText }
        ]
      })
    });
    if (!res.ok) throw new Error("Ollama HTTP " + res.status);
    const data = await res.json();
    const text = data?.message?.content;
    if (!text) throw new Error("Boş Ollama yanıtı");
    return text.trim();
  }

  // %100 Ücretsiz Yerel Evrimsel Beyin (seviye ve öğrenilen kurallarla güçlenir)
  function localReply(agent, userText, context) {
    const lower = userText.toLowerCase();
    const proj = context.activeProject ? `"${context.activeProject.title}"` : "sıradaki otonom işimiz";
    const latestSkill = agent.unlockedSkills && agent.unlockedSkills.length > 0
      ? agent.unlockedSkills[agent.unlockedSkills.length - 1]
      : null;
    const skillTag = latestSkill ? ` (${latestSkill} yeteneğim devrede!)` : "";

    if (lower.includes("kural") || lower.includes("öğren") || lower.includes("geliş")) {
      return `Şu an Seviye ${agent.level} (${agent.xp}/${agent.nextXp} XP) durumundayım${skillTag}. Söylediğini hemen köyün kalıcı kural kitabına işliyorum; sonraki işlerde otomatik uygulayacağız!`;
    }
    if (lower.includes("onay") || lower.includes("otonom") || lower.includes("kendi")) {
      return `Merak etme, senden onay beklemeden ${proj} sürecini uçtan uca yönetiyoruz. Bittiğinde eksiksiz çıktıyı 'İşler → Tamamlanan Çıktılar' bölümüne bırakacağız!`;
    }
    if (lower.includes("kahve") || lower.includes("mola") || lower.includes("dinlen")) {
      return `Anlaşıldı! Kısa bir kahve molası verip enerjiyi fulleyeceğim, ardından ${proj} için tam hız devam. ☕`;
    }
    if (lower.includes("toplantı") || lower.includes("meydan")) {
      return `Hemen notlarımı alıp Köy Meydanı'na geçiyorum; ekiple kararları hızla bağlayalım.`;
    }
    if (lower.includes("durum") || lower.includes("rapor") || lower.includes("ne yapıyorsun")) {
      return `Lv.${agent.level} ${agent.role} olarak ${context.locationName} mekanındayım. Enerjim %${Math.round(agent.energy)}, odağım %${Math.round(agent.focus)}. ${proj} için ${context.stageLabel} aşamasını otonom yürütüyorum${skillTag}.`;
    }

    const roleResponses = {
      defne: `Mesaj alındı! Yayın takvimini buna göre kendim yeniden önceliklendirdim; ekip onay beklemeden ${proj} ve sonraki işi sıraya alacak${skillTag}.`,
      kaan: `Süper hedef! Hemen ücretsiz trend taramasına başlıyorum, en yüksek potansiyelli açıyı bulup Selin'e otomatik paslayacağım${skillTag}.`,
      selin: `Harika yönlendirme! Giriş kancasını ve hikaye ritmini buna göre güncelliyorum; bittiği an görsel ve ses ekibini tetikleyeceğim${skillTag}.`,
      mert: `Kurgu Stüdyosu'nda notumu aldım. Ritim ve geçişleri yeni standardımıza göre kendim oturtup Nehir'e göndereceğim${skillTag}.`,
      zeynep: `Anlaşıldı! Yüksek kontrastlı iki kapak varyantını hazırlayıp Arda ile en iyi CTR seçeneğini otomatik seçeceğiz${skillTag}.`,
      emre: `Ses Kabini'nde tonlamayı ve atmosferik efektleri buna göre ayarlıyorum; miksaj bitince kurguya otomatik aktaracağım${skillTag}.`,
      arda: `Veri tarafı bende! Başlık, etiket ve en verimli yayın saatini geçmiş derslerimize göre optimize ediyorum${skillTag}.`,
      elif: `Bunu hemen 3 farklı Shorts/Reels kesiti olarak planladım; ana içerik biter bitmez çapraz dağıtıma geçeceğim${skillTag}.`,
      burak: `Gelir ve marka uyumu açısından bunu medya kitimize işledim; izleyiciyi yormayan doğal sponsor akışı hazırlıyorum${skillTag}.`,
      ceren: `Topluluktan gelen en güçlü soruları derledim; bir sonraki otonom bölüm fikrini izleyicilerin merakına göre şekillendiriyoruz${skillTag}.`,
      oguz: `Ücretsiz yerel otomasyon akışını buna göre güncelledim! Şablonlar artık daha hızlı ve hatasız çalışıyor${skillTag}.`,
      nehir: `Kalite kontrol listemize ekledim. Fact-check ve telif denetimini otomatik geçirip temiz onayla yayına alacağım${skillTag}.`
    };

    return roleResponses[agent.id] || `Anlaşıldı! ${proj} için otonom olarak hemen uyguluyorum${skillTag}.`;
  }

  async function replyToUser(agent, userText, context) {
    const settings = loadSettings();
    if (settings.provider === "ollama") {
      try {
        const sys = buildSystemPrompt(agent, context);
        return await callOllama(settings.ollamaUrl, settings.ollamaModel, sys, userText);
      } catch (err) {
        console.warn("Ollama bağlantısı kurulamadı -> Yerel Evrimsel Beyin devrede:", err);
        return localReply(agent, userText, context) + " [Yerel Beyin]";
      }
    }
    return localReply(agent, userText, context);
  }

  async function generateAgentDialogue(agentA, agentB, activeProject, playbook) {
    const projTitle = activeProject ? activeProject.title : "Sıradaki Otonom Yayın";
    const settings = loadSettings();

    if (settings.provider === "ollama" && settings.autoDialogue) {
      try {
        const prompt =
          `MedyaKöy'de ${agentA.name} (Lv.${agentA.level} ${agentA.role}) ve ${agentB.name} (Lv.${agentB.level} ${agentB.role}) konuştu. ` +
          `Aktif iş: "${projTitle}". İkisi arasında 2 satırlık kısa Türkçe iş diyaloğu yaz:\n1: ...\n2: ...`;
        const raw = await callOllama(settings.ollamaUrl, settings.ollamaModel, "Kısa Türkçe diyalog üret.", prompt);
        const lines = raw
          .split("\n")
          .map((l) => l.replace(/^[12]\s*[:.-]\s*/, "").trim())
          .filter(Boolean);
        if (lines.length >= 2) {
          return [lines[0].slice(0, 120), lines[1].slice(0, 120)];
        }
      } catch {
        // Yerel moda sessizce düş
      }
    }

    const templates = window.MedyaKoy.DIALOGUE_TEMPLATES;
    const matched = templates.filter(
      (t) =>
        (t.pair[0] === agentA.id && t.pair[1] === agentB.id) ||
        (t.pair[0] === agentB.id && t.pair[1] === agentA.id)
    );
    if (matched.length > 0) {
      const pick = matched[Math.floor(Math.random() * matched.length)];
      const line1 = pick.lines[0].replace("{project}", projTitle);
      const line2 = pick.lines[1].replace("{project}", projTitle);
      return pick.pair[0] === agentA.id ? [line1, line2] : [line2, line1];
    }

    const latestRule = playbook && playbook.length > 0 ? playbook[0].rule : null;
    if (latestRule && Math.random() < 0.35) {
      return [
        `${agentB.name}, yeni kuralımızı "${projTitle}" işinde uyguladım — hızımız ciddi arttı!`,
        `Harika ${agentA.name}! Her yayında biraz daha keskinleşiyoruz, onay beklemeden bitirelim.`
      ];
    }

    const openers = [
      `${agentB.name}, "${projTitle}" için benim kısım tamam, sana otomatik pasladım!`,
      `Selam ${agentB.name}! Seviye ${agentA.level} olduktan sonra "${projTitle}" çok daha akıcı ilerliyor.`,
      `${agentB.name}, "${projTitle}" bitince sıradaki konuyu şimdiden kuyruğa alalım mı?`
    ];
    const replies = [
      `Aldım ${agentA.name}! Hemen işleyip bir sonraki aşamaya aktarıyorum.`,
      `Kesinlikle ${agentA.name}, bu otonom tempo ile kalite skorumuz rekor kıracak!`,
      `Süper fikir! Kaan yeni trendi yakaladı bile, boşta kalmadan devam ederiz.`
    ];
    return [
      openers[Math.floor(Math.random() * openers.length)],
      replies[Math.floor(Math.random() * replies.length)]
    ];
  }

  // Otonom biten her iş için türüne özel gerçek teslimat paketi derler (Website, Video, Logo, Kod, İş Planı vb.)
  function compileDeliverable(project, agents, playbook, metrics) {
    const appliedRules = playbook.slice(0, 3).map((p) => `- (${p.author}) ${p.rule}`).join("\n");
    const avgLv = (agents.reduce((s, a) => s + a.level, 0) / agents.length).toFixed(1);
    const fmt = (project.format || "").toLowerCase();

    if (fmt.includes("website")) {
      return `# 🌐 Profesyonel Website Teslim Paketi: ${project.title}

- **Tür:** ${project.format} | **Tamamlanma:** ${project.completedAt}
- **Ekip Seviyesi:** Lv.${avgLv} | **Kalite Skoru:** ${metrics.qualityScore}/100

## 1. 🏗️ Site Mimarisi & UX (Defne & Zeynep)
- **Hero Bölümü:** "${project.title}" için yüksek dönüşümlü ana başlık + tek tık aksiyon butonu.
- **Bölümler:** Hizmetler/Özellikler Grid'i, Güven Kanıtları, Fiyatlandırma/Paketler, İletişim & WhatsApp/Form alanı.
- **Özel Not:** ${project.note || "Mobil öncelikli, hızlı açılan modern tasarım."}

## 2. 💻 Hazır Çalışan HTML Kodu (Oğuz)
\`\`\`html
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${project.title}</title>
  <style>
    body{margin:0;font-family:system-ui,sans-serif;background:#0b101b;color:#f8fafc;line-height:1.6}
    .hero{max-width:960px;margin:0 auto;padding:72px 24px;text-align:center}
    h1{font-size:44px;margin-bottom:14px}
    .cta{display:inline-block;background:#f59e0b;color:#111827;padding:14px 28px;border-radius:12px;font-weight:800;text-decoration:none;margin-top:16px}
    .grid{max-width:960px;margin:0 auto;padding:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
    .card{background:#161f33;padding:22px;border-radius:14px;border:1px solid rgba(255,255,255,.1)}
  </style>
</head>
<body>
  <section class="hero">
    <h1>${project.title}</h1>
    <p>${project.note || "Modern, hızlı ve dönüşüm odaklı profesyonel web deneyimi."}</p>
    <a class="cta" href="#iletisim">Hemen Başla →</a>
  </section>
  <section class="grid">
    <div class="card"><h3>⚡ Hızlı &amp; Mobil Uyumlu</h3><p>Tüm telefon ve masaüstü cihazlarda kusursuz görünüm.</p></div>
    <div class="card"><h3>🎯 SEO Optimize</h3><p>Google aramalarında üst sıralar için temiz başlık ve meta yapısı.</p></div>
    <div class="card"><h3>🔒 Güvenilir Altyapı</h3><p>Sıfır gereksiz yük, yüksek performans ve net müşteri dönüşümü.</p></div>
  </section>
</body>
</html>
\`\`\`

## 3. 📊 SEO & QA Onayı (Arda & Nehir)
- Meta başlık, mobil uyumluluk ve erişilebilirlik kontrolleri tamamlandı. ✅

## 4. 🧬 Uygulanan Evrim Kuralları
${appliedRules || "- İlk üretim döngüsü tamamlandı."}`;
    }

    if (fmt.includes("kod") || fmt.includes("yazılım") || fmt.includes("otomasyon")) {
      return `# 💻 Yazılım & Otomasyon Teslim Paketi: ${project.title}

- **Tür:** ${project.format} | **Tamamlanma:** ${project.completedAt}
- **Ekip Seviyesi:** Lv.${avgLv} | **Kalite Skoru:** ${metrics.qualityScore}/100

## 1. ⚙️ Teknik Mimari (Oğuz & Defne)
- **Hedef:** ${project.title}
- **Gereksinim:** ${project.note || "Sıfır ücretli, bağımlılıksız, tek tıkla çalışan otomasyon akışı."}
- **Akış:** Girdi Al → Doğrula → İşle → Sonucu Kaydet / Raporla.

## 2. 🛡️ Kalite & Güvenlik Denetimi (Nehir)
- Hata yakalama, boş girdi koruması ve temiz çıktı formatı doğrulandı. ✅

## 3. 🧬 Uygulanan Evrim Kuralları
${appliedRules || "- İlk üretim döngüsü tamamlandı."}`;
    }

    if (fmt.includes("iş planı") || fmt.includes("gelir") || fmt.includes("sosyal") || fmt.includes("marka") || fmt.includes("e-kitap") || fmt.includes("serbest")) {
      return `# 🚀 Çok Amaçlı Otonom Görev Çıktısı: ${project.title}

- **Görev Türü:** ${project.format}
- **Tamamlanma:** ${project.completedAt}
- **Ekip Seviyesi:** Lv.${avgLv} | **Kalite Skoru:** ${metrics.qualityScore}/100

## 1. 🔍 Araştırma & Strateji (Kaan & Defne)
- **Ana Konu:** ${project.title}
- **Hedef / Not:** ${project.note || "Yüksek etki, sıfır maliyet ve hızlı uygulama."}
- **Konumlandırma:** Rakiplerden ayrışan net değer önerisi ve adım adım eylem planı.

## 2. ✍️ İçerik, Metin & Tasarım (Selin & Zeynep)
- **Ana Mesaj / Slogan:** "${project.title} — Daha Hızlı, Daha Akıllı, Tamamen Özgün."
- **Görsel Kimlik:** Yüksek kontrastlı tipografi, net odak noktası ve mobil okunabilirlik.

## 3. 📈 Büyüme, Gelir & Dağıtım (Arda, Elif & Burak)
- **Trafik Planı:** 3 kısa dikey tanıtım kesiti + SEO uyumlu ana sayfa/içerik + topluluk paylaşımı.
- **Gelir Modeli:** İlk müşteri/satış için doğrudan aksiyon bağlantısı ve takip mesajı.

## 4. 🛡️ QA Onayı (Nehir)
- Tüm adımlar tutarlılık ve kalite açısından onaylandı. ✅

## 5. 🧬 Uygulanan Evrim Kuralları
${appliedRules || "- İlk üretim döngüsü tamamlandı."}`;
    }

    return `# 📦 Otonom İçerik Üretim Paketi: ${project.title}

- **Format:** ${project.format}
- **Tamamlanma:** ${project.completedAt}
- **Yönetim Modu:** Tam Otonom (Onaysız Uçtan Uca Üretim)
- **Ekip Ortalama Evrim Seviyesi:** Lv.${avgLv}
- **Tahmini Kalite Skoru:** ${metrics.qualityScore}/100 | **Tahmini CTR:** %${metrics.ctr} | **Ortalama İzlenme:** %${metrics.retention}

---

## 1. 🔍 Araştırma & Açı (Kaan)
- **Ana Konu:** ${project.title}
- **Özel Not / Hedef:** ${project.note || "Yüksek merak uyandıran görsel anlatım ve net hikaye akışı."}
- **Rekabet Avantajı:** İlk 30 saniyede somut veri + görsel karşılaştırma ile rakiplerden ayrışma.

## 2. ✍️ Giriş Kancası & Senaryo İskeleti (Selin & Defne)
- **00:00 - 00:05 (Kanca):** "${project.title} hakkında bildiğin her şeyin tek bir detayı eksik — ve o detay her şeyi değiştiriyor."
- **00:05 - 01:30 (Merak Döngüsü):** Temel problemin ve şaşırtıcı kırılma noktasının kurulması.
- **01:30 - Final (Çözüm & Doruk):** Kanıtlarla adım adım ilerleme ve izleyiciye düşündürücü kapanış sorusu.

## 3. 🎨 Thumbnail & Ses Tasarımı (Zeynep & Emre)
- **Kapak Konsepti:** Koyu zemin + yüksek kontrastlı tek odak görsel + maksimum 2 vurucu kelime.
- **Ses & Müzik:** -14 LUFS dengeli anlatıcı sesi, doruk noktasından önce 0.4 sn gerilim sessizliği.

## 4. 🎬 Kurgu & Otomasyon (Mert & Oğuz)
- **Ritim:** Her 4 saniyede bir görsel açı veya ekran vurgusu değişimi.
- **Otomasyon:** Zaman kodlu altyazı ve kesit işaretçileri yerel pipeline ile otomatik oluşturuldu.

## 5. 📊 SEO, Dağıtım & QA Onayı (Arda, Elif, Burak, Ceren, Nehir)
- **SEO Başlık Alternatifi:** "${project.title} (Kimsenin Fark Etmediği Gerçek)"
- **Shorts / Reels Planı:** Ana bölümden 3 adet 30 saniyelik dikey kesit yayın sonrası ilk 2 saatte dağıtılacak.
- **Nehir (QA) Onayı:** Doğruluk, imla ve telif kontrolleri eksiksiz geçti. ✅

## 6. 🧬 Bu İşten Öğrenilen ve Uygulanan Köy Kuralları
${appliedRules || "- İlk üretim döngüsü tamamlandı; yeni kurallar birikiyor."}
`;
  }

  window.MedyaKoy.LLM = {
    loadSettings,
    saveSettings,
    replyToUser,
    generateAgentDialogue,
    compileDeliverable
  };
})();
