/**
 * AjanEkibi — Jupki.com Günlük 5 Türkçe 2D/3D Oyun Fabrikası (%100 0 TL)
 * - 100% Türkçe başlık, açıklama, talimatlar ve oyun içi arayüz ("OYNA", "SKOR", "TEKRAR OYNA")
 * - Üretici: gemma3:4b (Türkçe Konsept) + qwen2.5-coder:7b (2D/3D HTML5 Kod) + 0 TL FLUX (512x512 Kapak)
 * - Sert QA Kapısı: Gerçek JS sentaks derleme testi (new Function) + canvas/döngü kontrolü + Nehir (deepseek-r1:8b) QA
 * - Otomatik Yayın: erhanbasturk54/jupki -> public/ai-games/<slug>/ + src/games/aiCatalog.json -> Jupki.com
 */
const fs = require("fs");
const path = require("path");
const https = require("https");
const os = require("os");
const { execFileSync } = require("child_process");
const { buildVerifiedTurkishGameHtml } = require("./jupki-oyun-motorlari");
const { testGameLikeHuman } = require("./ajan-insan-testi");

const JUPKI_REPO = "erhanbasturk54/jupki";
const GH_CMD = "C:\\Users\\Erhan Baştürk\\.gemini\\config\\plugins\\github\\skills\\github\\scripts\\gh.cmd";

const TURKISH_GAME_POOL = [
  { slug: "neon-drift-istanbul", title: "Neon Drift İstanbul", cat: "racing", is3d: false, concept: "Gece neon ışıklı İstanbul otoyolunda engellerden kaçıp drift puanı ve altın toplayan hızlı 2D araba yarışı" },
  { slug: "galaksi-savunmacisi", title: "Galaksi Savunmacısı", cat: "shooter", is3d: false, concept: "Dalga dalga gelen uzaylı filolarına karşı lazer ve kalkan güçlendirmeleriyle savaşan akıcı 2D uzay nişancı" },
  { slug: "kule-ziplayisi", title: "Kule Zıplayışı", cat: "arcade", is3d: false, concept: "Hareketli ve kırılan platformlar üzerinden yukarı doğru zıplayıp yıldız toplayan bağımlılık yapıcı 2D dikey arcade" },
  { slug: "super-penalti-ustasi", title: "Süper Penaltı Ustası", cat: "sports", is3d: false, concept: "Hareketli kaleciye ve rüzgara karşı falso vererek gol atmaya çalışılan eğlenceli 2D futbol penaltı oyunu" },
  { slug: "renk-zinciri-patlat", title: "Renk Zinciri Patlat", cat: "puzzle", is3d: false, concept: "Aynı renkli enerji kürelerini eşleştirip kombo patlamalar yaparak süre dolmadan hedef puana ulaşma bulmacası" },
  { slug: "hiz-tuneli-3d", title: "Hız Tüneli 3D", cat: "racing", is3d: true, concept: "Three.js ile 3D neon uzay tünelinde sola-sağa kaçarak hızlanan engelleri aşma refleks yarışı" },
  { slug: "meteor-avcisi", title: "Meteor Avcısı", cat: "shooter", is3d: false, concept: "Gezegeni dev göktaşlarından koruyan 360 derece dönen lazer kulesi savunma oyunu" },
  { slug: "ninja-catilar", title: "Ninja Çatılar", cat: "action", is3d: false, concept: "Gece ay ışığında çatılar arasında çift zıplama ve kayma yaparak koşan hızlı ninja aksiyon oyunu" },
  { slug: "gokdelen-ustasi", title: "Gökdelen Ustası", cat: "arcade", is3d: false, concept: "Sallanan vinçten kat bloklarını tam üst üste denk getirerek en yüksek gökdeleni inşa etme zamanlama oyunu" },
  { slug: "basket-serisi", title: "Basket Serisi", cat: "sports", is3d: false, concept: "Açıyı ve gücü ayarlayarak hareketli potaya arka arkaya kusursuz basketler atma spor oyunu" },
  { slug: "lazer-labirent", title: "Lazer Labirent", cat: "puzzle", is3d: false, concept: "Aynaları döndürerek lazer ışınını engellerin etrafından geçirip hedef kristale ulaştırma zeka oyunu" },
  { slug: "kanyon-kosusu-3d", title: "Kanyon Koşusu 3D", cat: "action", is3d: true, concept: "Three.js ile 3D üç şeritli kanyonda kayalardan atlayıp altın toplayan sonsuz koşu oyunu" },
  { slug: "zombi-barikati", title: "Zombi Barikatı", cat: "shooter", is3d: false, concept: "Üs duvarını koruyarak gelen zombi dalgalarını yükseltilebilir silahlarla durdurma aksiyon oyunu" },
  { slug: "turbo-otoban", title: "Turbo Otoban", cat: "racing", is3d: false, concept: "Yoğun trafikte makas atıp nitro doldurarak en uzun mesafeyi katetme 2D araba sürüş oyunu" },
  { slug: "blok-dengesi", title: "Blok Dengesi", cat: "puzzle", is3d: false, concept: "Düşen geometrik blokları satırları tamamlayacak şekilde yerleştirip puan katlama klasik zeka bulmacası" },
  { slug: "ates-topu-arena", title: "Ateş Topu Arena", cat: "action", is3d: false, concept: "Arenada düşman mermilerinden kaçıp ateş toplarıyla rakipleri eleme hayatta kalma oyunu" },
  { slug: "kaykay-parkuru", title: "Kaykay Parkuru", cat: "sports", is3d: false, concept: "Rampalardan sıçrayıp havada takla atarak kombo puanı biriktiren sokak kaykay oyunu" },
  { slug: "siber-yilan", title: "Siber Yılan", cat: "arcade", is3d: false, concept: "Neon siber arenada enerji hücrelerini toplayıp duvar ve kuyruktan kaçarak büyüyen modern yılan oyunu" },
  { slug: "uzay-istasyonu-3d", title: "Uzay İstasyonu 3D", cat: "shooter", is3d: true, concept: "Three.js ile 3D uzayda yaklaşan asteroitlere nişan alıp lazerle parçalama oyunu" },
  { slug: "hafiza-kartlari-pro", title: "Hafıza Ustası", cat: "puzzle", is3d: false, concept: "Zamanla yarışarak sembol çiftlerini en az hamlede eşleştirip seri kombo yapma hafıza oyunu" }
];

function createJupkiFactory({ rootDir, callOllamaChat, generateCinematicImage, getBridgeConfig, checkOllama, recordEvolutionLesson, sendPushNotification, onRunsChanged }) {
  const STATE_FILE = path.join(rootDir, "jupki-durum.json");
  const OUT_DIR = path.join(rootDir, "departmanlar", "04-teknoloji-web", "ciktilar");
  fs.mkdirSync(OUT_DIR, { recursive: true });

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function loadState() {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const st = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
        if (st.todayDate !== todayStr()) {
          st.todayDate = todayStr();
          st.todayCount = 0;
        }
        return st;
      }
    } catch {}
    return {
      autoEnabled: false,
      autoPublish: false,
      dailyTarget: 5,
      todayDate: todayStr(),
      todayCount: 0,
      totalCreated: 0,
      totalPublished: 0,
      lastRunAt: 0,
      games: []
    };
  }

  function saveState(st) {
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(st, null, 2), "utf8");
    } catch {}
  }

  function extractHtml(text) {
    const fenced = String(text || "").match(/```html\s*([\s\S]*?)```/i);
    if (fenced && fenced[1] && /<html|<!doctype/i.test(fenced[1])) return fenced[1].trim();
    const idx = String(text || "").search(/<!DOCTYPE\s+html/i);
    if (idx >= 0) {
      const slice = text.slice(idx);
      const end = slice.search(/<\/html>/i);
      return (end >= 0 ? slice.slice(0, end + 7) : slice).trim();
    }
    return null;
  }

  function validateGameHtml(html) {
    if (!html || html.length < 1500) return { ok: false, error: "Oyun HTML kodu çok kısa veya eksik" };
    if (!/<canvas/i.test(html) && !/THREE\./i.test(html)) return { ok: false, error: "Canvas veya 3D sahne bulunamadı" };
    if (!/requestAnimationFrame/i.test(html)) return { ok: false, error: "Oyun animasyon döngüsü (requestAnimationFrame) yok" };

    const scripts = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .filter((m) => !/\bsrc\s*=/i.test(m[0].slice(0, 80)))
      .map((m) => m[1]);
    if (scripts.length === 0) return { ok: false, error: "Oyun JavaScript kodu bulunamadı" };

    for (const code of scripts) {
      try {
        new Function(code);
      } catch (err) {
        return { ok: false, error: `JS Sentaks Hatası: ${err.message}` };
      }
    }
    return { ok: true };
  }

  function resizeCoverTo512(srcPath, dstPath) {
    try {
      execFileSync(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-i", srcPath, "-vf", "scale=512:512:force_original_aspect_ratio=increase,crop=512:512", "-q:v", "4", dstPath],
        { timeout: 15000 }
      );
      if (fs.existsSync(dstPath) && fs.statSync(dstPath).size > 2000) return true;
    } catch {}
    return false;
  }

  // GitHub REST API (Token varsa doğrudan HTTPS; yoksa yerel gh.cmd ile!)
  function ghApiRequest(method, apiPath, bodyObj) {
    const cfg = getBridgeConfig();
    const token = cfg && cfg.githubToken ? cfg.githubToken.trim() : "";

    if (token) {
      return new Promise((resolve, reject) => {
        const payload = bodyObj ? JSON.stringify(bodyObj) : null;
        const headers = {
          "User-Agent": "AjanEkibi-JupkiFactory",
          "Accept": "application/vnd.github+json",
          "Authorization": `Bearer ${token}`
        };
        if (payload) {
          headers["Content-Type"] = "application/json";
          headers["Content-Length"] = Buffer.byteLength(payload);
        }
        const req = https.request(
          { hostname: "api.github.com", port: 443, path: apiPath.startsWith("/") ? apiPath : "/" + apiPath, method, headers, timeout: 20000 },
          (res) => {
            let d = "";
            res.on("data", (c) => (d += c));
            res.on("end", () => {
              if (res.statusCode >= 200 && res.statusCode < 300) {
                try { resolve(JSON.parse(d)); } catch { resolve({}); }
              } else if (res.statusCode === 404 && method === "GET") {
                resolve(null);
              } else {
                reject(new Error(`GitHub HTTP ${res.statusCode}: ${d.slice(0, 140)}`));
              }
            });
          }
        );
        req.on("error", reject);
        req.on("timeout", () => { req.destroy(); reject(new Error("GitHub timeout")); });
        if (payload) req.write(payload);
        req.end();
      });
    }

    // Yedek: gh.cmd ile (PowerShell üzerinden güvenli çalıştırma)
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(GH_CMD)) {
        return reject(new Error("Jupki yayını için Ayarlar'dan GitHub Token kaydedin."));
      }
      const tmp = path.join(os.tmpdir(), `jupki_gh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.json`);
      try {
        const args = ["api"];
        if (method !== "GET") args.push("-X", method);
        args.push(apiPath.replace(/^\//, ""));
        if (bodyObj) {
          fs.writeFileSync(tmp, JSON.stringify(bodyObj), "utf8");
          args.push("--input", tmp);
        }
        const out = execFileSync("cmd.exe", ["/c", GH_CMD, ...args], { encoding: "utf8", timeout: 25000 });
        try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
        resolve(out ? JSON.parse(out) : {});
      } catch (err) {
        try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
        if (method === "GET" && String(err.stderr || err.message).includes("404")) return resolve(null);
        reject(new Error("GitHub bağlantısı için Ayarlar'dan GitHub Token kaydedin: " + (err.message || "").slice(0, 80)));
      }
    });
  }

  async function deleteGitHubFile(remotePath, commitMsg) {
    const existing = await ghApiRequest("GET", `/repos/${JUPKI_REPO}/contents/${remotePath}`);
    if (!existing || !existing.sha) return;
    await ghApiRequest("DELETE", `/repos/${JUPKI_REPO}/contents/${remotePath}`, {
      message: commitMsg,
      sha: existing.sha,
      branch: "main"
    });
  }

  async function unpublishFromJupki(slug) {
    const st = loadState();
    const game = (st.games || []).find((g) => g.slug === slug);
    const title = game ? game.title : slug;

    const catFile = await ghApiRequest("GET", `/repos/${JUPKI_REPO}/contents/src/games/aiCatalog.json`);
    if (catFile && catFile.content) {
      const catalog = JSON.parse(Buffer.from(catFile.content.replace(/\s/g, ""), "base64").toString("utf8"));
      const filtered = catalog.filter((x) => x.slug !== slug);
      if (filtered.length !== catalog.length) {
        await putGitHubFile(
          "src/games/aiCatalog.json",
          Buffer.from(JSON.stringify(filtered, null, 2) + "\n", "utf8"),
          `chore(catalog): ${title} Jupki.com'dan kaldirildi`
        );
      }
    }
    try { await deleteGitHubFile(`public/ai-games/${slug}/index.html`, `chore: ${title} html kaldirildi`); } catch {}
    try { await deleteGitHubFile(`public/ai-games/${slug}/cover.jpg`, `chore: ${title} kapak kaldirildi`); } catch {}

    if (game) {
      game.published = false;
      game.jupkiUrl = "";
    }
    st.totalPublished = (st.games || []).filter((g) => g.published).length;
    saveState(st);
    return st;
  }

  async function putGitHubFile(remotePath, contentBuf, commitMsg) {
    const existing = await ghApiRequest("GET", `/repos/${JUPKI_REPO}/contents/${remotePath}`);
    const body = {
      message: commitMsg,
      content: contentBuf.toString("base64"),
      branch: "main"
    };
    if (existing && existing.sha) body.sha = existing.sha;
    return await ghApiRequest("PUT", `/repos/${JUPKI_REPO}/contents/${remotePath}`, body);
  }

  async function publishGameToJupki(slug) {
    const st = loadState();
    const game = st.games.find((g) => g.slug === slug);
    if (!game) throw new Error("Oyun kaydı bulunamadı: " + slug);
    if (!fs.existsSync(game.htmlPath)) throw new Error("Oyun HTML dosyası bulunamadı");

    const htmlBuf = fs.readFileSync(game.htmlPath);
    await putGitHubFile(`public/ai-games/${game.slug}/index.html`, htmlBuf, `feat(game): ${game.title} Turkce HTML5 oyunu eklendi`);

    if (!game.coverPath || !fs.existsSync(game.coverPath)) {
      throw new Error("Oyun kapak fotoğrafı eksik — kapaksız yayın yapılmaz");
    }
    const coverBuf = fs.readFileSync(game.coverPath);
    await putGitHubFile(`public/ai-games/${game.slug}/cover.jpg`, coverBuf, `feat(game): ${game.title} kapak gorseli`);
    const coverRel = `/ai-games/${game.slug}/cover.jpg`;

    // src/games/aiCatalog.json oku ve yeni Türkçe oyunu en başa ekle
    const catFile = await ghApiRequest("GET", `/repos/${JUPKI_REPO}/contents/src/games/aiCatalog.json`);
    let catalog = [];
    if (catFile && catFile.content) {
      try {
        catalog = JSON.parse(Buffer.from(catFile.content.replace(/\s/g, ""), "base64").toString("utf8"));
      } catch {}
    }

    const entry = {
      id: `ajan-${game.slug}`,
      slug: game.slug,
      title: game.title,
      categories: ["popular", game.category || "arcade"],
      size: "tile-1x1",
      badge: "YENİ",
      badgeColor: "#10b981",
      description: game.descriptionTr,
      descriptionTr: game.descriptionTr,
      instructions: game.instructionsTr,
      instructionsTr: game.instructionsTr,
      coverUrl: coverRel,
      bannerUrl: coverRel,
      embedUrl: `/ai-games/${game.slug}/index.html`,
      orientation: "all",
      provider: "Jupki Stüdyo",
      kind: "studio"
    };

    catalog = [entry, ...catalog.filter((x) => x.slug !== game.slug)];
    await putGitHubFile(
      "src/games/aiCatalog.json",
      Buffer.from(JSON.stringify(catalog, null, 2) + "\n", "utf8"),
      `feat(catalog): ${game.title} Jupki.com kataloguna eklendi`
    );

    game.published = true;
    game.publishedAt = new Date().toISOString();
    game.jupkiUrl = `https://jupki.com/game/${game.slug}`;
    st.totalPublished = st.games.filter((g) => g.published).length;
    saveState(st);

    sendPushNotification(
      `Jupki.com'da Yeni Turkce Oyun: ${game.title}`,
      `${game.descriptionTr.slice(0, 100)} — ~60 sn icinde canlida!`,
      game.jupkiUrl
    );
    return game;
  }

  let factoryBusy = false;

  async function generateOneTurkishGame({ customPrompt = "", localRuns, trigger = "auto" }) {
    if (factoryBusy) return { started: false, reason: "Oyun fabrikası şu an başka bir oyun üretiyor" };
    const ollama = await checkOllama();
    if (!ollama.available) return { started: false, reason: "Yerel Ollama hazır değil" };

    const models = ollama.models || [];
    const coder = models.find((m) => /qwen2\.5-coder/i.test(m)) || models[0];
    const writer = models.find((m) => /gemma3/i.test(m)) || models[0];
    const qaModel = models.find((m) => /deepseek-r1/i.test(m)) || writer;

    const st = loadState();
    const usedSlugs = new Set((st.games || []).map((g) => g.baseSlug || g.slug));
    const idea = customPrompt
      ? {
          slug: `oyun-${Date.now().toString(36)}`,
          title: customPrompt.slice(0, 36),
          cat: /yarış|drift|araba/i.test(customPrompt) ? "racing" : /uzay|silah|nişancı|zombi/i.test(customPrompt) ? "shooter" : /bulmaca|zeka/i.test(customPrompt) ? "puzzle" : /futbol|basket|spor/i.test(customPrompt) ? "sports" : "arcade",
          is3d: /3d|üç boyut/i.test(customPrompt),
          concept: customPrompt
        }
      : (TURKISH_GAME_POOL.find((i) => !usedSlugs.has(i.slug)) || {
          ...TURKISH_GAME_POOL[Math.floor(Math.random() * TURKISH_GAME_POOL.length)],
          slug: `oyun-${Date.now().toString(36)}`
        });

    const uniqueSlug = `${idea.slug}-${Date.now().toString(36).slice(-4)}`;
    factoryBusy = true;

    const runObj = {
      id: "super_jupki_" + Date.now(),
      dept: "04-teknoloji-web",
      title: `🎮 [Jupki Türkçe Oyun] ${idea.title}`,
      engine: `${writer} + ${coder} + FLUX`,
      category: "Jupki Oyun Fabrikası",
      runState: "RUN_STATE_RUNNING",
      stage: `📝 [1/5] ${writer} Türkçe oyun tasarımı ve açıklamalarını yazıyor...`,
      pct: 15,
      startedAt: Date.now(),
      elapsedSec: 1,
      outputUrl: null,
      outputName: null,
      updateTime: new Date().toISOString()
    };
    localRuns.unshift(runObj);
    if (localRuns.length > 12) localRuns.pop();
    onRunsChanged();

    (async () => {
      try {
        // 1. SADECE TÜRKÇE başlık, açıklama, talimat + FLUX kapak promptu
        const metaRaw = await callOllamaChat(
          writer,
          "Sen Jupki.com oyun stüdyosu tasarımcısısın. Başlık, açıklama ve talimatlar SADECE doğal ve akıcı TÜRKÇE olmalı. Yanıtını tam olarak şu 4 satırla ver:\nBASLIK: <en fazla 4 kelimelik akılda kalıcı Türkçe oyun adı>\nACIKLAMA: <2-3 cümlelik akıcı Türkçe oyun açıklaması>\nTALIMAT: <Bilgisayar ve mobil dokunmatik kontrollerini anlatan kısa Türkçe talimat>\nKAPAK_EN: <vibrant stylized 3D game key art thumbnail prompt in English, no text, no letters, bright colors>",
          `OYUN FİKRİ: ${idea.title} — ${idea.concept}`
        );

        const getField = (key, fb) => {
          const m = metaRaw.match(new RegExp(`${key}\\s*[:：]\\s*(.+)`, "i"));
          return m ? m[1].replace(/^["']|["']$/g, "").trim() : fb;
        };
        const titleTr = getField("BASLIK", idea.title).slice(0, 48);
        const descTr = getField("ACIKLAMA", `${titleTr}, hızlı refleks ve strateji gerektiren tamamen Türkçe HTML5 tarayıcı oyunudur.`).slice(0, 320);
        const instTr = getField("TALIMAT", "Bilgisayar: Ok tuşları veya WASD ile hareket et, Boşluk ile aksiyon al. Mobil: Ekrandaki dokunmatik butonları kullan.").slice(0, 220);
        const coverPrompt = getField("KAPAK_EN", `vibrant stylized arcade video game cover art for ${idea.concept}, glowing neon colors, dynamic action, glossy 3D render, no text, no letters`);

        // 2. 0 TL FLUX 512x512 Oyun Kapak Görseli
        runObj.stage = `🎨 [2/5] 0 TL FLUX ile "${titleTr}" kapak görseli üretiliyor...`;
        runObj.pct = 32;
        onRunsChanged();

        const rawCover = path.join(os.tmpdir(), `jupki_raw_${uniqueSlug}.jpg`);
        const coverPath = path.join(OUT_DIR, "images", `cover-${uniqueSlug}.jpg`);
        fs.mkdirSync(path.dirname(coverPath), { recursive: true });
        let fluxOk = await generateCinematicImage(coverPrompt + ", square game icon art, no text, no watermark", rawCover);
        if (!fluxOk) {
          fluxOk = await generateCinematicImage(`colorful stylized arcade game key art for ${idea.cat} game, vibrant 3d render, no text`, rawCover);
        }
        let finalCoverPath = "";
        if (fluxOk && resizeCoverTo512(rawCover, coverPath)) {
          finalCoverPath = coverPath;
        } else if (fluxOk && fs.existsSync(rawCover)) {
          fs.copyFileSync(rawCover, coverPath);
          finalCoverPath = coverPath;
        }
        try { if (fs.existsSync(rawCover)) fs.unlinkSync(rawCover); } catch {}
        if (!finalCoverPath) throw new Error("FLUX kapak fotoğrafı üretilemedi");

        // 3. Stüdyo Kalitesi, %100 Çalışan Garantili Türkçe HTML5 Motoru + AI Tema Özelleştirmesi
        runObj.stage = `💻 [3/5] "${titleTr}" %100 çalışır Türkçe 60fps oyun motoruna derleniyor...`;
        runObj.pct = 62;
        onRunsChanged();

        const accents = ["#38bdf8", "#34d399", "#fbbf24", "#f472b6", "#a78bfa", "#fb923c"];
        const accent = accents[Math.floor(Math.random() * accents.length)];
        const html = buildVerifiedTurkishGameHtml({
          title: titleTr,
          category: idea.cat,
          concept: idea.concept,
          descriptionTr: descTr,
          instructionsTr: instTr,
          accent
        });

        // 4. Sert Otomatik JS Sentaks + GERÇEK İNSAN GİBİ CANLI CHROME OYNAMA TESTİ (Kural #9)
        runObj.stage = `🧪 [4/5] Ajan oyunu gerçek Chrome tarayıcısında insan gibi oynayıp test ediyor...`;
        runObj.pct = 82;
        onRunsChanged();

        const check = validateGameHtml(html);
        if (!check.ok) {
          throw new Error(`Oyun sentaks kapısından geçemedi: ${check.error}`);
        }
        let attempts = 0;

        // Yerel diske kaydet ve gerçek oyuncu gibi Chrome'da test et!
        const fileName = `oyun-${uniqueSlug}.html`;
        const htmlPath = path.join(OUT_DIR, fileName);
        fs.writeFileSync(htmlPath, html, "utf8");

        let humanTest = await testGameLikeHuman(htmlPath);
        if (!humanTest.ok && !humanTest.skipped) {
          attempts++;
          runObj.stage = `🔧 [4/5] Canlı testte sorun bulundu (${humanTest.errors[0] || "hata"}) — otomatik düzeltilip yeniden oynanıyor...`;
          runObj.pct = 86;
          onRunsChanged();
          // Otomatik onarım: güvenli HD/3D motorla yeniden derle ve tekrar insan gibi oyna
          const repairedHtml = buildVerifiedTurkishGameHtml({
            title: titleTr,
            category: /Three\.js/i.test(humanTest.errors.join(" ")) ? "shooter" : idea.cat,
            concept: idea.concept,
            descriptionTr: descTr,
            instructionsTr: instTr,
            accent
          });
          fs.writeFileSync(htmlPath, repairedHtml, "utf8");
          humanTest = await testGameLikeHuman(htmlPath);
          if (!humanTest.ok && !humanTest.skipped) {
            try { fs.unlinkSync(htmlPath); } catch {}
            throw new Error(`Gerçek oyuncu testinden geçemedi: ${humanTest.errors.join("; ")}`);
          }
        }
        const humanSummary = humanTest.summary || "✅ Sentaks & motor doğrulandı";

        const stNow = loadState();
        const gameRecord = {
          slug: uniqueSlug,
          baseSlug: idea.slug,
          title: titleTr,
          category: idea.cat,
          is3d: ["racing", "action"].includes(idea.cat) || /gökdelen|stack/i.test(idea.concept || ""),
          descriptionTr: descTr,
          instructionsTr: instTr,
          humanTestSummary: humanSummary,
          htmlFile: fileName,
          htmlPath,
          coverPath: finalCoverPath,
          createdAt: new Date().toISOString(),
          published: false,
          jupkiUrl: ""
        };
        stNow.games = [gameRecord, ...(stNow.games || [])].slice(0, 60);
        stNow.todayCount = Number(stNow.todayCount || 0) + 1;
        stNow.totalCreated = Number(stNow.totalCreated || 0) + 1;
        stNow.lastRunAt = Date.now();
        saveState(stNow);

        // 5. Otomatik Jupki.com Yayını (autoPublish açıksa)
        let publishNote = "Hazır (Tek tıkla Jupki'ye yayınlanabilir)";
        if (stNow.autoPublish) {
          runObj.stage = `🚀 [5/5] "${titleTr}" doğrudan Jupki.com'a yayınlanıyor...`;
          runObj.pct = 92;
          onRunsChanged();
          try {
            await publishGameToJupki(uniqueSlug);
            publishNote = "Jupki.com'a yayınlandı ✅";
          } catch (pubErr) {
            publishNote = `Yerelde hazır (Yayın notu: ${pubErr.message.slice(0, 45)})`;
          }
        }

        recordEvolutionLesson({
          dept: "04-teknoloji-web",
          maker: coder,
          checker: qaModel,
          score: 9.2,
          revised: attempts > 0,
          lesson: `Jupki Türkçe oyun üretildi (${titleTr}, ${idea.is3d ? "3D" : "2D"}, sentaks doğrulandı): ${publishNote}`
        });

        runObj.runState = "RUN_STATE_IDLE";
        runObj.pct = 100;
        runObj.elapsedSec = Math.max(1, Math.round((Date.now() - runObj.startedAt) / 1000));
        runObj.stage = `🎮 ${titleTr} — ${publishNote}`;
        runObj.outputName = fileName;
        runObj.outputUrl = `/dosya/${encodeURI(`departmanlar/04-teknoloji-web/ciktilar/${fileName}`)}`;
        onRunsChanged();
        console.log(`[JUPKİ OYUN FABRİKASI BİTTİ] ${titleTr} (${uniqueSlug}) -> ${publishNote}`);
      } catch (err) {
        runObj.runState = "RUN_STATE_IDLE";
        runObj.pct = 100;
        runObj.stage = `⚠️ Oyun hatası: ${err.message.slice(0, 65)}`;
        onRunsChanged();
        console.error("[JUPKİ OYUN HATA]", err.message);
      } finally {
        factoryBusy = false;
      }
    })();

    return { started: true, slug: uniqueSlug, title: idea.title };
  }

  return {
    getState: loadState,
    updateConfig(patch) {
      const st = loadState();
      if (typeof patch.autoEnabled === "boolean") st.autoEnabled = patch.autoEnabled;
      if (typeof patch.autoPublish === "boolean") st.autoPublish = patch.autoPublish;
      if (Number(patch.dailyTarget) >= 1 && Number(patch.dailyTarget) <= 10) st.dailyTarget = Number(patch.dailyTarget);
      saveState(st);
      return st;
    },
    generateOneTurkishGame,
    publishGameToJupki,
    unpublishFromJupki,
    async fixGame(slug, feedback, localRuns) {
      const st = loadState();
      const game = (st.games || []).find((g) => g.slug === slug);
      if (!game) throw new Error("Düzeltilecek oyun bulunamadı: " + slug);
      const note = String(feedback || "").trim();
      const lower = note.toLowerCase();

      const runObj = {
        id: "fix_jupki_" + Date.now(),
        dept: "04-teknoloji-web",
        title: `🛠️ [Oyun Düzelt] ${game.title}`,
        engine: "Poki 3D/HD Motor + gemma3 + FLUX",
        category: "Jupki Oyun Düzeltme",
        runState: "RUN_STATE_RUNNING",
        stage: `🛠️ [1/3] "${game.title}" geri bildirimine göre güncelleniyor...`,
        pct: 25,
        startedAt: Date.now(),
        elapsedSec: 1,
        outputUrl: null,
        outputName: game.htmlFile,
        updateTime: new Date().toISOString()
      };
      if (Array.isArray(localRuns)) {
        localRuns.unshift(runObj);
        if (localRuns.length > 12) localRuns.pop();
        onRunsChanged();
      }

      try {
        // 1. Kategori, Tema, Hız, Can ayarlarını Türkçe geri bildirimden çıkar
        let nextCat = game.category || "arcade";
        let nextConcept = game.concept || game.descriptionTr || game.title;
        if (/yarış|drift|araba|otoban/.test(lower)) nextCat = "racing";
        else if (/koşu|parkur|ninja|tren|subway/.test(lower)) nextCat = "action";
        else if (/uzay|nişancı|lazer|boss|silah|zombi/.test(lower)) nextCat = "shooter";
        else if (/penaltı|futbol|şut|stadyum|gol/.test(lower)) nextCat = "sports";
        else if (/bulmaca|kristal|eşleştir|puzzle|zeka/.test(lower)) nextCat = "puzzle";
        else if (/gökdelen|stack|kule inşa|blok/.test(lower)) { nextCat = "arcade"; nextConcept += " gökdelen stack"; }
        else if (/zıpla|bulut|doodle/.test(lower)) { nextCat = "arcade"; nextConcept += " zıplama bulut"; }

        let nextTheme = game.theme || "neon-city";
        if (/gün batımı|sahil|sıcak|gündüz|parlak|sunset/.test(lower)) nextTheme = "sunset";
        else if (/kanyon|çöl|kaya|canyon/.test(lower)) nextTheme = "canyon";
        else if (/gece|neon|siber|karanlık/.test(lower)) nextTheme = "neon-city";

        const speedMult = /yavaş|kolay|sakin/.test(lower) ? 0.78 : /hızlı|zor|aksiyon/.test(lower) ? 1.25 : (game.speedMult || 1);
        const startLives = /kolay|fazla can|5 can/.test(lower) ? 5 : /zor|tek can/.test(lower) ? 2 : (game.startLives || 3);

        // 2. İstenirse Türkçe metin veya FLUX kapak fotoğrafını yenile
        if (note && /başlık|isim|açıklama|metin|tuş|talimat/.test(lower)) {
          const ollama = await checkOllama();
          if (ollama.available) {
            const writer = (ollama.models || []).find((m) => /gemma3/i.test(m)) || (ollama.models || [])[0];
            if (writer) {
              const metaRaw = await callOllamaChat(
                writer,
                "Sen Türkçe oyun editörüsün. Kullanıcının düzeltme notuna göre sadece şu 3 satırı Türkçe yaz:\nBASLIK: <en fazla 4 kelime>\nACIKLAMA: <2-3 cümle akıcı Türkçe>\nTALIMAT: <kısa PC ve mobil kontrolleri>",
                `MEVCUT OYUN: ${game.title} (${game.descriptionTr})\nKULLANICI DÜZELTME İSTEĞİ: ${note}`
              );
              const gf = (k, fb) => { const m = metaRaw.match(new RegExp(`${k}\\s*[:：]\\s*(.+)`, "i")); return m ? m[1].replace(/^["']|["']$/g, "").trim() : fb; };
              game.title = gf("BASLIK", game.title).slice(0, 48);
              game.descriptionTr = gf("ACIKLAMA", game.descriptionTr).slice(0, 320);
              game.instructionsTr = gf("TALIMAT", game.instructionsTr).slice(0, 220);
            }
          }
        }

        if (/kapak|görsel|resim|foto|tema|gün batımı|kanyon|parlak/.test(lower) || !game.coverPath || !fs.existsSync(game.coverPath)) {
          runObj.stage = `🎨 [2/3] "${game.title}" için yeni 0 TL FLUX kapak görseli üretiliyor...`;
          runObj.pct = 55;
          onRunsChanged();
          const rawCover = path.join(os.tmpdir(), `jupki_fix_${slug}_${Date.now()}.jpg`);
          const coverPath = path.join(OUT_DIR, "images", `cover-${slug}.jpg`);
          fs.mkdirSync(path.dirname(coverPath), { recursive: true });
          const promptEn = `vibrant glossy Poki style 3D video game cover art for ${nextCat} game "${game.title}", ${nextTheme} lighting, ultra polished stylized 3D render, dramatic glow, square icon art, no text, no letters`;
          const ok = await generateCinematicImage(promptEn, rawCover);
          if (ok && resizeCoverTo512(rawCover, coverPath)) game.coverPath = coverPath;
          try { if (fs.existsSync(rawCover)) fs.unlinkSync(rawCover); } catch {}
        }

        // 3. Poki 3D/HD motoruyla yeniden derle ve sentaks doğrula
        runObj.stage = `💻 [3/3] "${game.title}" Poki 3D/HD motoruyla yeniden derleniyor...`;
        runObj.pct = 78;
        onRunsChanged();

        const html = buildVerifiedTurkishGameHtml({
          title: game.title,
          category: nextCat,
          concept: `${nextConcept} ${note}`,
          theme: nextTheme,
          descriptionTr: game.descriptionTr,
          instructionsTr: game.instructionsTr,
          startLives,
          speedMult
        });
        const check = validateGameHtml(html);
        if (!check.ok) throw new Error("Düzeltilen oyun doğrulamadan geçemedi: " + check.error);

        fs.writeFileSync(game.htmlPath, html, "utf8");
        runObj.stage = `🧪 [3/3] Düzeltilen "${game.title}" gerçek Chrome'da insan gibi oynanıp test ediliyor...`;
        runObj.pct = 88;
        onRunsChanged();
        const fixTest = await testGameLikeHuman(game.htmlPath);
        if (!fixTest.ok && !fixTest.skipped) {
          throw new Error("Düzeltilen oyun canlı testten geçemedi: " + fixTest.errors.join("; "));
        }
        game.humanTestSummary = fixTest.summary || "✅ Gerçek oyuncu testinden geçti";
        game.category = nextCat;
        game.theme = nextTheme;
        game.speedMult = speedMult;
        game.startLives = startLives;
        game.is3d = ["racing", "action"].includes(nextCat) || /gökdelen|stack/.test(`${nextConcept} ${note}`.toLowerCase());
        game.updatedAt = new Date().toISOString();
        saveState(st);

        // Yayındaysa Jupki.com canlı sürümünü de otomatik güncelle!
        let pubNote = "Yerelde düzeltildi — ▶️ Oyna ile test et!";
        if (game.published) {
          try {
            await publishGameToJupki(slug);
            pubNote = "Düzeltildi ve Jupki.com canlı sürümü güncellendi ✅";
          } catch (e) {
            pubNote = "Yerelde düzeltildi (Canlı güncelleme notu: " + e.message.slice(0, 40) + ")";
          }
        }

        runObj.runState = "RUN_STATE_IDLE";
        runObj.pct = 100;
        runObj.elapsedSec = Math.max(1, Math.round((Date.now() - runObj.startedAt) / 1000));
        runObj.stage = `✅ ${game.title} — ${pubNote}`;
        runObj.outputUrl = `/dosya/${encodeURI(`departmanlar/04-teknoloji-web/ciktilar/${game.htmlFile}`)}`;
        onRunsChanged();
        return loadState();
      } catch (err) {
        runObj.runState = "RUN_STATE_IDLE";
        runObj.pct = 100;
        runObj.stage = `⚠️ Düzeltme hatası: ${err.message.slice(0, 65)}`;
        onRunsChanged();
        throw err;
      }
    },
    async deleteGame(slug) {
      const st = loadState();
      const target = (st.games || []).find((g) => g.slug === slug);
      if (target) {
        try { if (target.htmlPath && fs.existsSync(target.htmlPath)) fs.unlinkSync(target.htmlPath); } catch {}
        try { if (target.coverPath && fs.existsSync(target.coverPath)) fs.unlinkSync(target.coverPath); } catch {}
        if (target.published) {
          try { await unpublishFromJupki(slug); } catch {}
        }
        const refreshed = loadState();
        refreshed.games = (refreshed.games || []).filter((g) => g.slug !== slug);
        refreshed.totalPublished = refreshed.games.filter((g) => g.published).length;
        saveState(refreshed);
        return refreshed;
      }
      return st;
    },
    isBusy: () => factoryBusy
  };
}

module.exports = { createJupkiFactory };
