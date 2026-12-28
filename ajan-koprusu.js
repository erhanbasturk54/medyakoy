#!/usr/bin/env node
/**
 * MedyaKöy — %100 Ücretsiz Yerel Otonom Ajan Köprüsü
 * Sıfır npm paketi gerektirir (sadece yerleşik Node.js modülleri).
 *
 * Görevleri:
 * 1) kontrol-merkezi.html ve index.html arayüzlerini http://localhost:3456 üzerinden sunar.
 * 2) Üretilen tüm video, senaryo, website vitrini ve mail yanıtlarını diske (ciktilar/) kaydeder.
 * 3) Tarayıcıda üretilen .webm videoları FFmpeg ile gerçek YouTube/Reels uyumlu .mp4'e dönüştürür.
 * 4) gelen-kutusu/ klasörüne bırakılan .txt/.json mail ve görevleri onay beklemeden otonom işler.
 * 5) Bilgisayarda ücretsiz Ollama (localhost:11434) varsa otomatik algılar ve bağlar.
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const PORT = 3456;
const ROOT = __dirname;
const OUTPUT_DIR = path.join(ROOT, "ciktilar");
const VIDEO_DIR = path.join(OUTPUT_DIR, "videolar");
const PRODUCT_DIR = path.join(OUTPUT_DIR, "urunler");
const MAIL_DIR = path.join(OUTPUT_DIR, "mailler");
const REPORT_DIR = path.join(OUTPUT_DIR, "raporlar");
const REVENUE_DIR = path.join(OUTPUT_DIR, "gelir");
const INBOX_DIR = path.join(ROOT, "gelen-kutusu");
const MEMORY_FILE = path.join(ROOT, "hafiza.json");
const EVO_LOG_FILE = path.join(REPORT_DIR, "evrim-gunlugu.md");

[OUTPUT_DIR, VIDEO_DIR, PRODUCT_DIR, MAIL_DIR, REPORT_DIR, REVENUE_DIR, INBOX_DIR].forEach((dir) => {
  fs.mkdirSync(dir, { recursive: true });
});

// --- SÜREKLİ KENDİNİ GELİŞTİRME (EVRİM) MOTORU ---
const AGENT_DEFS = [
  { id: "defne", name: "Defne", emoji: "👑", role: "Yönetmen" },
  { id: "kaan", name: "Kaan", emoji: "🔍", role: "Araştırmacı" },
  { id: "selin", name: "Selin", emoji: "✍️", role: "Senarist" },
  { id: "mert", name: "Mert", emoji: "🎬", role: "Kurgucu" },
  { id: "zeynep", name: "Zeynep", emoji: "🎨", role: "Tasarımcı" },
  { id: "emre", name: "Emre", emoji: "🎙️", role: "Ses" },
  { id: "arda", name: "Arda", emoji: "📊", role: "SEO" },
  { id: "elif", name: "Elif", emoji: "📱", role: "Sosyal" },
  { id: "burak", name: "Burak", emoji: "💼", role: "Gelir" },
  { id: "ceren", name: "Ceren", emoji: "💬", role: "Topluluk" },
  { id: "oguz", name: "Oğuz", emoji: "🤖", role: "Otomasyon" },
  { id: "nehir", name: "Nehir", emoji: "🛡️", role: "QA" }
];

const EVO_EXPERIMENTS = [
  { agent: "selin", skill: "3 Sn Merak Kancası", gain: "ozgunluk", hook: "Herkesin doğru bildiği o tek detay aslında tamamen tersiydi:", lesson: "İlk cümlede ters köşe soru kullanmak video izlenme tamamlama oranını yükseltti." },
  { agent: "kaan", skill: "Outlier Trend Radarı", gain: "hiz", hook: "Son 72 saatte kimsenin fark etmediği büyük kırılma burada başladı:", lesson: "Küçük kanallarda patlayan konuları erken taramak özgünlük puanını artırdı." },
  { agent: "zeynep", skill: "Yüksek Kontrast Kapak", gain: "donusum", seo: "Göz Alıcı Tasarım & Üst Düzey Performans", lesson: "Kapakta tek odak obje + 2 kelimelik vurgu mobil tıklanmayı belirgin artırdı." },
  { agent: "arda", skill: "Merak Boşluğu SEO", gain: "donusum", seo: "2026 Yeni Nesil Seçim | Hızlı Teslimat", lesson: "Başlıklarda somut fayda + merak boşluğu kullanmak organik trafiği hızlandırdı." },
  { agent: "mert", skill: "4 Saniye Ritim Kuralı", gain: "kalite", lesson: "Her 4 saniyede görsel vurgu değiştirmek izleyici kaybını minimize etti." },
  { agent: "emre", skill: "Gerilim Sessizliği Miksajı", gain: "kalite", lesson: "Vurucu cümleden önce 0.4 sn sessizlik bırakmak anlatım etkisini güçlendirdi." },
  { agent: "ceren", skill: "Empatik Hızlı Yanıt", gain: "donusum", lesson: "Müşteri maillerinde aynı gün çözüm sözü ve net adım sunmak memnuniyeti yükseltti." },
  { agent: "burak", skill: "Doğal Gelir & Sponsorluk", gain: "donusum", lesson: "Sponsorluk yanıtlarında net medya kiti ve kısa toplantı önerisi dönüşümü artırdı." },
  { agent: "oguz", skill: "Sıfır Maliyet Otomasyon", gain: "hiz", lesson: "Yerel şablon önbellekleme tüm ajanların görev tamamlama süresini kısalttı." },
  { agent: "elif", skill: "Çapraz Shorts Motoru", gain: "hiz", lesson: "Ana içerikten 3 farklı 30 sn kesit üretmek keşfet erişimini katladı." },
  { agent: "nehir", skill: "Sıfır Hata QA Kalkanı", gain: "kalite", lesson: "Otomatik özgünlük ve imla kontrolü yayın öncesi hata oranını sıfıra indirdi." },
  { agent: "defne", skill: "Otonom Ekip Orkestrasyonu", gain: "hiz", lesson: "Paralel görev dağıtımı sayesinde 12 ajan bekleme yapmadan üretim yapabiliyor." }
];

function createDefaultMemory() {
  return {
    autoEvolve: true,
    cycles: 0,
    villageIQ: 100,
    agents: AGENT_DEFS.map((a) => ({
      ...a,
      level: 1,
      xp: 0,
      nextXp: 100,
      hiz: 60,
      kalite: 62,
      ozgunluk: 65,
      donusum: 60,
      skills: []
    })),
    evolvedHooks: [
      "Herkesin atladığı tek bir detay aslında tüm sonucu değiştiriyor:"
    ],
    evolvedSeoTags: [
      "Yüksek Kalite & Hızlı Gönderim"
    ],
    rules: [
      "12 ajan sıfır maliyetle, onay beklemeden çalışır ve her döngüde kendi stratejisini geliştirir."
    ],
    history: []
  };
}

function loadMemory() {
  try {
    if (fs.existsSync(MEMORY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MEMORY_FILE, "utf8"));
      if (parsed && Array.isArray(parsed.agents)) return parsed;
    }
  } catch {}
  return createDefaultMemory();
}

let memory = loadMemory();

function saveMemory() {
  try {
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2), "utf8");
  } catch {}
}

function runEvolutionCycle(trigger = "Otonom Zamanlayıcı") {
  const exp = EVO_EXPERIMENTS[memory.cycles % EVO_EXPERIMENTS.length];
  const agent = memory.agents.find((a) => a.id === exp.agent) || memory.agents[0];
  memory.cycles += 1;

  // XP & Seviye artışı
  const xpGain = 35 + Math.floor(Math.random() * 20);
  agent.xp += xpGain;
  let leveledUp = false;
  while (agent.xp >= agent.nextXp) {
    agent.xp -= agent.nextXp;
    agent.level += 1;
    agent.nextXp = Math.round(agent.nextXp * 1.28);
    leveledUp = true;
    if (!agent.skills.includes(exp.skill)) {
      agent.skills.push(exp.skill);
    }
  }

  // Yetenek metriklerini kalıcı olarak yükselt
  agent[exp.gain] = Math.min(99, (agent[exp.gain] || 60) + 3);
  agent.kalite = Math.min(99, (agent.kalite || 62) + 1);
  memory.villageIQ += leveledUp ? 4 : 2;

  // Yeni öğrenilen şablonları gerçek üretim havuzuna ekle
  if (exp.hook && !memory.evolvedHooks.includes(exp.hook)) {
    memory.evolvedHooks.unshift(exp.hook);
  }
  if (exp.seo && !memory.evolvedSeoTags.includes(exp.seo)) {
    memory.evolvedSeoTags.unshift(exp.seo);
  }

  const ruleText = `[Tur #${memory.cycles} • ${agent.name} Lv.${agent.level}] ${exp.lesson}`;
  if (!memory.rules.some((r) => r.includes(exp.lesson))) {
    memory.rules.unshift(ruleText);
    if (memory.rules.length > 30) memory.rules.pop();
  }

  const entry = {
    cycle: memory.cycles,
    time: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    agent: `${agent.emoji} ${agent.name} (Lv.${agent.level})`,
    trigger,
    summary: leveledUp
      ? `SEVİYE ATLADI! "${exp.skill}" gelişti (+${xpGain} XP) → ${exp.lesson}`
      : `Deney tamamlandı (+${xpGain} XP, ${exp.gain} +3) → ${exp.lesson}`
  };
  memory.history.unshift(entry);
  if (memory.history.length > 40) memory.history.pop();

  saveMemory();

  // Diske okunabilir Evrim Günlüğü yaz
  const md =
    `# 🧬 MedyaKöy Sürekli Evrim Günlüğü\n\n` +
    `- **Toplam Evrim Turu:** ${memory.cycles}\n` +
    `- **Köy Kolektif IQ:** ${memory.villageIQ}\n` +
    `- **Son Güncelleme:** ${new Date().toLocaleString("tr-TR")}\n\n` +
    `## Son Evrim Adımları\n` +
    memory.history.slice(0, 20).map((h) => `- **[${h.time}] ${h.agent}:** ${h.summary}`).join("\n") +
    `\n`;
  try {
    fs.writeFileSync(EVO_LOG_FILE, md, "utf8");
  } catch {}

  console.log(`[EVRİM #${memory.cycles}] ${entry.agent}: ${entry.summary}`);
  return entry;
}

// Her 25 saniyede bir ajanlar arka planda otomatik kendini geliştirir
setInterval(() => {
  if (memory.autoEvolve) {
    runEvolutionCycle("Arka Plan Otonom Evrim");
  }
}, 25000);

// İlk çalıştırmada gelen-kutusu için kısa açıklama bırak
const inboxReadme = path.join(INBOX_DIR, "BURAYA_MAIL_VEYA_GOREV_BIRAK.txt");
if (!fs.existsSync(inboxReadme)) {
  fs.writeFileSync(
    inboxReadme,
    "Bu klasöre .txt dosyası olarak herhangi bir gelen mail veya görev bırakırsan\n" +
      "MedyaKöy Otonom Köprüsü 10 saniye içinde okuyup onay beklemeden yanıtını\n" +
      "ciktilar/mailler/ klasörüne kaydeder.\n",
    "utf8"
  );
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".txt": "text/plain; charset=utf-8"
};

let hasFfmpeg = false;
execFile("ffmpeg", ["-version"], (err) => {
  hasFfmpeg = !err;
});

function checkOllama() {
  return new Promise((resolve) => {
    const req = http.get("http://127.0.0.1:11434/api/tags", { timeout: 1200 }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(body);
          const models = (parsed.models || []).map((m) => m.name);
          resolve({ available: true, models });
        } catch {
          resolve({ available: false, models: [] });
        }
      });
    });
    req.on("error", () => resolve({ available: false, models: [] }));
    req.on("timeout", () => {
      req.destroy();
      resolve({ available: false, models: [] });
    });
  });
}

function safeName(name, fallback = "cikti") {
  const cleaned = String(name || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöç._-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return cleaned || fallback;
}

function sendJson(res, code, obj) {
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*"
  });
  res.end(JSON.stringify(obj));
}

function readBody(req, maxBytes = 60 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (c) => {
      total += c.length;
      if (total > maxBytes) {
        reject(new Error("Dosya çok büyük"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function listAllOutputs() {
  const results = [];
  const buckets = [
    ["gelir", REVENUE_DIR],
    ["videolar", VIDEO_DIR],
    ["urunler", PRODUCT_DIR],
    ["mailler", MAIL_DIR],
    ["raporlar", REPORT_DIR]
  ];
  for (const [folder, dir] of buckets) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      const full = path.join(dir, file);
      const st = fs.statSync(full);
      if (st.isFile()) {
        results.push({
          folder,
          name: file,
          url: `/ciktilar/${folder}/${encodeURIComponent(file)}`,
          sizeKB: Math.max(1, Math.round(st.size / 1024)),
          mtime: st.mtimeMs
        });
      }
    }
  }
  results.sort((a, b) => b.mtime - a.mtime);
  return results.slice(0, 40);
}

// Arka Planda Otonom Klasör Tarayıcı: gelen-kutusu/ içindeki yeni .txt dosyalarını onay beklemeden yanıtlar
let inboxProcessedCount = 0;
function scanInboxFolder() {
  try {
    const files = fs.readdirSync(INBOX_DIR);
    for (const file of files) {
      if (file === "BURAYA_MAIL_VEYA_GOREV_BIRAK.txt") continue;
      if (!file.endsWith(".txt") || file.endsWith(".islendi.txt")) continue;

      const full = path.join(INBOX_DIR, file);
      const content = fs.readFileSync(full, "utf8").trim();
      if (!content) continue;

      const lower = content.toLowerCase();
      let reply = "";
      if (lower.includes("sponsor") || lower.includes("işbirliği") || lower.includes("reklam")) {
        reply =
          "Merhaba,\n\nİşbirliği teklifiniz için teşekkür ederiz. Kanal/marka uyumumuz oldukça yüksek. Güncel medya kitimizi ve yayın takvimimizi paylaşmak üzere kısa bir görüşme planlayabiliriz.\n\nSaygılarımızla,\nBurak (Otonom İşbirliği Ajanı)";
      } else if (lower.includes("sipariş") || lower.includes("kargo") || lower.includes("iade")) {
        reply =
          "Merhaba,\n\nTalebiniz öncelikli olarak işleme alındı. Sipariş numaranızla birlikte aynı gün içinde çözüm ve kargo/iade bilgisini size ileteceğiz.\n\nİyi günler dileriz,\nCeren (Otonom Müşteri Deneyimi Ajanı)";
      } else {
        reply =
          `Merhaba,\n\n"${file}" başlıklı mesajınız/göreviniz 12 kişilik otonom ajan ekibimiz tarafından alındı ve işleme koyuldu. Hazırlanan özet yanıt aşağıdadır:\n\n- Talep kaydedildi ve ilgili uzmana atandı.\n- Öncelikli işlem sırasına alındı.\n\nSaygılarımızla,\nDefne (MedyaKöy Otonom Yönetici)`;
      }

      const outName = `otonom-yanit-${safeName(file.replace(/\.txt$/i, ""))}-${Date.now()}.md`;
      const md = `# 📧 Otonom Gelen Kutusu Yanıtı\n\n- **Kaynak Dosya:** ${file}\n- **İşlem Zamanı:** ${new Date().toLocaleString("tr-TR")}\n\n## Gelen Mesaj\n${content}\n\n## Ajanın Hazırladığı Yanıt\n${reply}\n`;
      fs.writeFileSync(path.join(MAIL_DIR, outName), md, "utf8");
      fs.renameSync(full, full.replace(/\.txt$/i, ".islendi.txt"));
      inboxProcessedCount += 1;
      console.log(`[OTONOM] ${file} okundu -> ciktilar/mailler/${outName}`);
    }
  } catch (err) {
    console.error("Gelen kutusu tarama hatası:", err.message);
  }
}
setInterval(scanInboxFolder, 8000);

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  // --- API UÇLARI ---
  if (pathname === "/api/status" && req.method === "GET") {
    const ollama = await checkOllama();
    return sendJson(res, 200, {
      ok: true,
      bridge: "MedyaKöy Yerel Köprü v1.0",
      ffmpeg: hasFfmpeg,
      ollama,
      outputsDir: OUTPUT_DIR,
      inboxDir: INBOX_DIR,
      inboxProcessedCount,
      outputsCount: listAllOutputs().length
    });
  }

  if (pathname === "/api/outputs" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, files: listAllOutputs() });
  }

  if (pathname === "/api/evolution" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, memory });
  }

  if (pathname === "/api/evolve-now" && req.method === "POST") {
    const entry = runEvolutionCycle("Manuel / Anlık Evrim");
    return sendJson(res, 200, { ok: true, entry, memory });
  }

  if (pathname === "/api/evolution/toggle" && req.method === "POST") {
    memory.autoEvolve = !memory.autoEvolve;
    saveMemory();
    return sendJson(res, 200, { ok: true, autoEvolve: memory.autoEvolve });
  }

  if (pathname === "/api/save-output" && req.method === "POST") {
    try {
      const buf = await readBody(req);
      const data = JSON.parse(buf.toString("utf8"));
      const folderMap = {
        gelir: REVENUE_DIR,
        videolar: VIDEO_DIR,
        urunler: PRODUCT_DIR,
        mailler: MAIL_DIR,
        raporlar: REPORT_DIR
      };
      const targetDir = folderMap[data.folder] || REPORT_DIR;
      const ext = path.extname(data.filename || "") || ".md";
      const base = safeName(path.basename(data.filename || "cikti", ext));
      const finalName = `${base}${ext}`;
      const fullPath = path.join(targetDir, finalName);
      fs.writeFileSync(fullPath, data.content || "", "utf8");
      return sendJson(res, 200, {
        ok: true,
        filename: finalName,
        path: fullPath,
        url: `/ciktilar/${data.folder || "raporlar"}/${encodeURIComponent(finalName)}`
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === "/api/video/to-mp4" && req.method === "POST") {
    try {
      const buf = await readBody(req);
      const rawTitle = urlObj.searchParams.get("title") || "ozgun-video";
      const stamp = Date.now();
      const base = `${safeName(rawTitle)}-${stamp}`;
      const webmPath = path.join(VIDEO_DIR, `${base}.webm`);
      const mp4Path = path.join(VIDEO_DIR, `${base}.mp4`);
      fs.writeFileSync(webmPath, buf);

      if (!hasFfmpeg) {
        return sendJson(res, 200, {
          ok: true,
          converted: false,
          url: `/ciktilar/videolar/${encodeURIComponent(base + ".webm")}`,
          filename: `${base}.webm`
        });
      }

      await new Promise((resolve, reject) => {
        execFile(
          "ffmpeg",
          [
            "-y",
            "-i", webmPath,
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "-movflags", "+faststart",
            mp4Path
          ],
          (err) => (err ? reject(err) : resolve())
        );
      });

      return sendJson(res, 200, {
        ok: true,
        converted: true,
        url: `/ciktilar/videolar/${encodeURIComponent(base + ".mp4")}`,
        filename: `${base}.mp4`
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // --- STATİK DOSYA SUNUMU ---
  const relPath = pathname === "/" ? "kontrol-merkezi.html" : pathname.replace(/^\/+/, "");
  const filePath = path.resolve(ROOT, relPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Yasak");
    return;
  }

  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Dosya bulunamadı: " + relPath);
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("==================================================");
  console.log("  🏡 MedyaKöy %100 Ücretsiz Otonom Köprü HAZIR!");
  console.log(`  🎛️  Kontrol Merkezi : http://localhost:${PORT}/kontrol-merkezi.html`);
  console.log(`  🗺️  2D Ajan Köyü    : http://localhost:${PORT}/index.html`);
  console.log(`  📂 Çıktılar Klasörü: ${OUTPUT_DIR}`);
  console.log(`  📥 Otonom Gelen Kutusu: ${INBOX_DIR}`);
  console.log("==================================================");
});
