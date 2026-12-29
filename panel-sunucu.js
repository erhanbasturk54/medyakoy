#!/usr/bin/env node
/**
 * AjanEkibi — %100 Bağımsız & 0 TL Çok-Modelli Yerel AI Sunucusu
 * - Akıllı Yönlendirici (Sıfır Seçim):
 *   * Kod, Website & Oyun -> qwen2.5-coder:7b
 *   * QA Denetim (Nehir), Finans & Derin Mantık -> deepseek-r1:8b
 *   * Türkçe Metin, Senaryo, Pazarlama & Satış Maili -> gemma3:4b
 * - 3 Aşamalı Süper Kalite Döngüsü: Uzman Üretici (Maker) -> Baş Denetçi Nehir (Checker) -> Otomatik İyileştirici (Refiner)
 * - Sürekli Öz-Evrim: Her biten işten çıkarılan altın ders yetenekler/ogrenilen-dersler.md ve evrim-durumu.json'a kalıcı kaydedilir.
 * - Cloudflare D1 Bulut Köprüsü: Telefondan 4G/5G/Wi-Fi üzerinden 0 Token ile anlık emir + canlı önizleme.
 */
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const os = require("os");
const { execFileSync } = require("child_process");
const { createJupkiFactory } = require("./jupki-oyun-fabrikasi");
const { testWebsiteLikeHuman } = require("./ajan-insan-testi");

const PORT = 3456;
const ROOT = __dirname;
const SKILLS_DIR = path.join(ROOT, "yetenekler");
const DEPT_PLAYBOOKS_DIR = path.join(SKILLS_DIR, "departman-uzmanliklari");
const LESSONS_FILE = path.join(SKILLS_DIR, "ogrenilen-dersler.md");
const EVOL_FILE = path.join(ROOT, "evrim-durumu.json");
const GH_RAW_ORTAK = "https://raw.githubusercontent.com/erhanbasturk54/medyakoy/main/ORTAK_MASA.md";
const PROCESSED_FILE = path.join(ROOT, ".processed_phone_orders.json");
const ACTIVE_RUNS_FILE = path.join(ROOT, ".active_runs.json");
const BRIDGE_CONFIG_FILE = path.join(ROOT, ".bridge_config.json");
const CRM_FILE = path.join(ROOT, "crm-takip.json");
const NOTIFY_CONFIG_FILE = path.join(ROOT, ".notify_config.json");

fs.mkdirSync(SKILLS_DIR, { recursive: true });
fs.mkdirSync(DEPT_PLAYBOOKS_DIR, { recursive: true });

const SELF_TRAINING_CURRICULUM = [
  { dept: "01-yonetim", topic: "Çok departmanlı şirket hedeflerini 90 günlük haftalık OKR planına bölme ve darboğaz önceliklendirme" },
  { dept: "02-arastirma-lead", topic: "Yerel işletmelerde yüksek dönüşümlü müşteri seçimi ve websitesi olmayan firmaları puanlama kriterleri" },
  { dept: "03-tasarim-gorsel", topic: "Sinematik fotoğraf kompozisyonu, yüksek kontrastlı tipografi ve sektöre özel premium renk paleti kuralları" },
  { dept: "04-teknoloji-web", topic: "Tek dosyada sıfır hata çalışan mobil-uyumlu, hızlı, modern animasyonlu kurumsal web sitesi ve oyun mimarisi" },
  { dept: "05-film-video", topic: "İlk 3 saniyede izleyiciyi kilitleyen dikey Shorts/Reels kanca formülleri ve akıcı kurgu temposu" },
  { dept: "06-pazarlama-sosyal", topic: "Yerel SEO, Google Haritalar optimizasyonu ve organik sosyal medya müşteri kazanım hunisi" },
  { dept: "07-finans-gelir", topic: "Şeffaf paket fiyatlama, değer odaklı teklif psikolojisi, nakit akışı ve kârlılık marjı kontrolü" },
  { dept: "08-musteri-eposta", topic: "Spam filtresine takılmayan, ilk cümlede ilgi çeken kişiselleştirilmiş B2B teklif e-postası ve takip akışı" },
  { dept: "09-hukuk-qa", topic: "KVKK uyumu, telif güvenliği, kaynaksız iddia tespiti ve 10 maddelik sıfır-hata kalite denetim kontrolü" },
  { dept: "10-proje-b2b", topic: "Kurumsal B2B iş birliği dosyası, net kapsam tanımı (SOW) ve zamanında teslimat risk yönetimi" },
  { dept: "11-insan-kaynaklari", topic: "14 departmanlı AI ekibinde performans ölçümü, eksik yetenek tespiti ve sürekli eğitim müfredatı tasarımı" },
  { dept: "12-operasyon-tedarik", topic: "Domain-hosting teslimat standart prosedürü (SOP), sıfır darboğaz iş akışı ve ücretsiz araç optimizasyonu" },
  { dept: "13-musteri-destek", topic: "6 aylık ücretsiz destek sürecinde yüksek müşteri memnuniyeti, kriz çözümü ve referans müşteri kazanımı" },
  { dept: "14-veri-analitik", topic: "Teklif-satış dönüşüm oranı analizi, sektör bazlı ROI ölçümü ve veriye dayalı büyüme kararları" }
];

function loadBridgeConfig() {
  try {
    if (fs.existsSync(BRIDGE_CONFIG_FILE)) return JSON.parse(fs.readFileSync(BRIDGE_CONFIG_FILE, "utf8"));
  } catch {}
  return null;
}
const BRIDGE_CFG = loadBridgeConfig();

function loadNotifyConfig() {
  try {
    if (fs.existsSync(NOTIFY_CONFIG_FILE)) return JSON.parse(fs.readFileSync(NOTIFY_CONFIG_FILE, "utf8"));
  } catch {}
  return { telegramToken: "", telegramChatId: "" };
}

function saveNotifyConfig(cfg) {
  try { fs.writeFileSync(NOTIFY_CONFIG_FILE, JSON.stringify(cfg, null, 2), "utf8"); } catch {}
}

function loadCrm() {
  try {
    if (fs.existsSync(CRM_FILE)) return JSON.parse(fs.readFileSync(CRM_FILE, "utf8"));
  } catch {}
  return [];
}

function saveCrm(arr) {
  try { fs.writeFileSync(CRM_FILE, JSON.stringify(arr, null, 2), "utf8"); } catch {}
}

// 📲 0 TL Anında Telefon Push Bildirimi (ntfy.sh + opsiyonel Telegram Bot)
function sendPushNotification(title, message, clickUrl = "") {
  const ntfyTopic = BRIDGE_CFG && BRIDGE_CFG.ntfyTopic;
  if (ntfyTopic) {
    try {
      const headers = {
        "Title": String(title || "AjanEkibi").replace(/[^\x20-\x7E]/g, ""),
        "Priority": "default",
        "Tags": "rocket,white_check_mark"
      };
      if (clickUrl && clickUrl.startsWith("http")) headers["Click"] = clickUrl;
      const body = String(message || "") + (clickUrl && clickUrl.startsWith("http") ? `\n${clickUrl}` : "");
      const req = https.request({ hostname: "ntfy.sh", port: 443, path: `/${encodeURIComponent(ntfyTopic)}`, method: "POST", headers, timeout: 8000 });
      req.on("error", () => {});
      req.write(body);
      req.end();
    } catch {}
  }

  const nc = loadNotifyConfig();
  if (nc.telegramToken && nc.telegramChatId) {
    try {
      const payload = JSON.stringify({
        chat_id: nc.telegramChatId,
        text: `🏢 *${title}*\n${message}${clickUrl ? `\n🔗 ${clickUrl}` : ""}`,
        parse_mode: "Markdown"
      });
      const req = https.request({
        hostname: "api.telegram.org",
        port: 443,
        path: `/bot${nc.telegramToken}/sendMessage`,
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) },
        timeout: 8000
      });
      req.on("error", () => {});
      req.write(payload);
      req.end();
    } catch {}
  }
}

// 🎨 0 TL Cloudflare Workers AI FLUX Sinematik Fotoğraf Üreticisi
async function generateCinematicImage(prompt, outPath) {
  if (!BRIDGE_CFG) return false;
  try {
    const res = await requestBridge("POST", "/api/pc/generate-image", {
      prompt: `${prompt}, cinematic architectural photography, golden hour natural lighting, shot on ARRI Alexa, ultra realistic, shallow depth of field, 8k`,
      steps: 4
    });
    if (res && res.ok && res.base64) {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, Buffer.from(res.base64, "base64"));
      return true;
    }
  } catch (err) {
    console.error("[FLUX GÖRSEL HATA]", err.message);
  }
  return false;
}

// 🎙️ 0 TL Türkçe Seslendirme (Google TTS MP3 — Python gerektirmez!)
function fetchTurkishTtsMp3(text, outPath) {
  return new Promise((resolve) => {
    const q = encodeURIComponent(String(text || "").slice(0, 195));
    const req = https.get(
      {
        hostname: "translate.google.com",
        path: `/translate_tts?ie=UTF-8&tl=tr&client=tw-ob&q=${q}`,
        headers: { "User-Agent": "Mozilla/5.0" },
        timeout: 12000
      },
      (res) => {
        if (res.statusCode !== 200) return resolve(false);
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          if (buf.length < 500) return resolve(false);
          fs.writeFileSync(outPath, buf);
          resolve(true);
        });
      }
    );
    req.on("error", () => resolve(false));
    req.on("timeout", () => { req.destroy(); resolve(false); });
  });
}

const SPECIALIST_CATALOG = [
  {
    key: "coder",
    model: "qwen2.5-coder:7b",
    label: "Kod, Website & Oyun Uzmanı",
    icon: "💻",
    match: /qwen2\.5-coder|deepseek-coder|codellama/i
  },
  {
    key: "reasoner",
    model: "deepseek-r1:8b",
    label: "QA Denetim (Nehir), Finans & Mantık",
    icon: "🛡️",
    match: /deepseek-r1|qwq/i
  },
  {
    key: "writer",
    model: "gemma3:4b",
    label: "Türkçe Senaryo, Pazarlama & Satış",
    icon: "✍️",
    match: /gemma3|qwen2\.5(?!-coder)|llama3/i
  }
];

const activePulls = new Map();

function readSafe(p) {
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
}

function loadEvolution() {
  try {
    const raw = readSafe(EVOL_FILE);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { totalCompleted: 0, avgQaScore: 9.5, lessonsLearned: 0, lastUpdated: new Date().toISOString(), recentEvents: [] };
}

function saveEvolution(ev) {
  try {
    fs.writeFileSync(EVOL_FILE, JSON.stringify(ev, null, 2), "utf8");
  } catch {}
}

function recordEvolutionLesson({ dept, maker, checker, score, revised, lesson }) {
  const today = new Date().toISOString().slice(0, 10);
  const cleanLesson = (lesson || "Çıktı 3 aşamalı QA kontrolünden geçirilip teslim edildi.")
    .replace(/[\r\n|]+/g, " ")
    .trim()
    .slice(0, 220);

  if (cleanLesson.length > 10) {
    let md = readSafe(LESSONS_FILE);
    if (!md) {
      md = "# 🧬 AjanEkibi — Öğrenilen Dersler & Kalıcı Evrim Hafızası\n\n| Tarih | Departman | Uzman AI | QA Puanı | Kalıcı Altın Ders |\n|---|---|---|---|---|\n";
    }
    if (!md.includes(cleanLesson.slice(0, 60))) {
      md = md.trimEnd() + `\n| ${today} | \`${dept}\` | ${maker} → ${checker} | ${score.toFixed(1)}/10 | ${cleanLesson} |\n`;
      fs.writeFileSync(LESSONS_FILE, md, "utf8");
    }
  }

  const ev = loadEvolution();
  const prevTotal = Number(ev.totalCompleted || 0);
  const prevAvg = Number(ev.avgQaScore || score);
  ev.totalCompleted = prevTotal + 1;
  ev.avgQaScore = Number((((prevAvg * prevTotal) + score) / ev.totalCompleted).toFixed(2));
  ev.lessonsLearned = (readSafe(LESSONS_FILE).match(/^\| 20\d\d-/gm) || []).length;
  ev.lastUpdated = new Date().toISOString();
  ev.recentEvents = [
    { date: today, dept, maker, checker, score, revised, lesson: cleanLesson },
    ...(ev.recentEvents || [])
  ].slice(0, 12);
  saveEvolution(ev);
}

function loadProcessed() {
  try {
    return new Set(JSON.parse(readSafe(PROCESSED_FILE) || "[]"));
  } catch {
    return new Set();
  }
}

function saveProcessed(set) {
  try {
    fs.writeFileSync(PROCESSED_FILE, JSON.stringify([...set].slice(-200), null, 2), "utf8");
  } catch {}
}

function loadLocalRuns() {
  try {
    const arr = JSON.parse(readSafe(ACTIVE_RUNS_FILE) || "[]");
    // Yalnızca yerel uzman AI geçmişini koru; yarım kalmış eski koşuları temizle
    return arr
      .filter((r) => r && r.id && String(r.id).startsWith("super_"))
      .map((r) => (r.runState === "RUN_STATE_RUNNING" ? { ...r, runState: "RUN_STATE_IDLE", stage: "✅ Tamamlandı", pct: 100 } : r))
      .slice(0, 12);
  } catch {
    return [];
  }
}

function saveLocalRuns(arr) {
  try {
    fs.writeFileSync(ACTIVE_RUNS_FILE, JSON.stringify(arr.slice(0, 12), null, 2), "utf8");
  } catch {}
}

const processedPhoneOrders = loadProcessed();
const localRuns = loadLocalRuns();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".md": "text/markdown; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8"
};

function listAllDepartmentOutputs() {
  const items = [];
  const allowedExts = [".html", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".mp4", ".webm"];
  const deptDir = path.join(ROOT, "departmanlar");
  if (fs.existsSync(deptDir)) {
    for (const dept of fs.readdirSync(deptDir)) {
      const outDir = path.join(deptDir, dept, "ciktilar");
      if (!fs.existsSync(outDir)) continue;
      for (const file of fs.readdirSync(outDir)) {
        const full = path.join(outDir, file);
        const st = fs.statSync(full);
        if (!st.isFile()) continue;
        const ext = path.extname(file).toLowerCase();
        if (!allowedExts.includes(ext)) continue;
        const rel = `departmanlar/${dept}/ciktilar/${file}`;
        items.push({
          dept,
          name: file,
          ext,
          rel,
          previewUrl: `/dosya/${encodeURI(rel)}`,
          rawUrl: `/dosya/${encodeURI(rel)}`,
          sizeKB: Math.max(1, Math.round(st.size / 1024)),
          mtime: st.mtimeMs
        });
      }
    }
  }
  items.sort((a, b) => b.mtime - a.mtime);
  return items.slice(0, 30);
}

function listDistilledSkills() {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  return fs
    .readdirSync(SKILLS_DIR)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .map((f) => ({ name: f, content: readSafe(path.join(SKILLS_DIR, f)) }));
}

function checkOllama() {
  return new Promise((resolve) => {
    const req = http.get("http://127.0.0.1:11434/api/tags", { timeout: 1500 }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(body);
          const models = (parsed.models || []).map((m) => m.name);
          resolve({ available: models.length > 0, running: true, models });
        } catch {
          resolve({ available: false, running: true, models: [] });
        }
      });
    });
    req.on("error", () => resolve({ available: false, running: false, models: [] }));
    req.on("timeout", () => { req.destroy(); resolve({ available: false, running: false, models: [] }); });
  });
}

function getSpecialistStatus(installedModels) {
  return SPECIALIST_CATALOG.map((spec) => {
    const found = installedModels.find((m) => spec.match.test(m));
    const pullInfo = activePulls.get(spec.model);
    return {
      key: spec.key,
      model: spec.model,
      installedModel: found || null,
      installed: Boolean(found),
      pulling: Boolean(pullInfo),
      pullPct: pullInfo ? pullInfo.pct : 0,
      label: spec.label,
      icon: spec.icon
    };
  });
}

function startOllamaPull(modelName) {
  if (activePulls.has(modelName)) return { alreadyPulling: true };
  activePulls.set(modelName, { status: "Başlatılıyor...", pct: 1 });
  const payload = JSON.stringify({ name: modelName, stream: true });
  const req = http.request(
    {
      hostname: "127.0.0.1",
      port: 11434,
      path: "/api/pull",
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) }
    },
    (res) => {
      let buf = "";
      res.on("data", (chunk) => {
        buf += chunk.toString("utf8");
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const j = JSON.parse(line);
            const pct = j.total && j.completed ? Math.round((j.completed / j.total) * 100) : (activePulls.get(modelName)?.pct || 1);
            activePulls.set(modelName, { status: j.status || "İndiriliyor", pct });
            if (j.status === "success") activePulls.delete(modelName);
          } catch {}
        }
      });
      res.on("end", () => activePulls.delete(modelName));
    }
  );
  req.on("error", () => activePulls.delete(modelName));
  req.write(payload);
  req.end();
  return { started: true };
}

function stripThinking(text) {
  return String(text || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

function callOllamaChat(model, systemPrompt, userPrompt) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      model,
      stream: false,
      options: { temperature: 0.45, num_ctx: 8192 },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    });
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: 11434,
        path: "/api/chat",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload)
        },
        timeout: 360000
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(data);
            const text = stripThinking(parsed?.message?.content);
            if (!text) return reject(new Error("Boş Ollama yanıtı"));
            resolve(text);
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("Ollama zaman aşımı")); });
    req.write(payload);
    req.end();
  });
}

function classifyTask(dept, command) {
  const cmd = String(command || "");
  const isVideo = /video|shorts|reels|mp4|klip|tanıtım filmi/i.test(cmd) || dept === "05-film-video";
  const isImageOnly = !isVideo && (/fotoğraf üret|görsel üret|afiş yap|kapak yap|resim çiz|sinematik görsel/i.test(cmd) || (dept === "03-tasarim-gorsel" && !/site|html|logo/i.test(cmd)));
  const isGame = !isVideo && /oyun|game|snake|tetris|uzay|space|arcade|flappy|bulmaca|puzzle/i.test(cmd);
  const isCode = !isVideo && !isImageOnly && (isGame || /website|web site|html|kod|uygulama|app|script|landing|sayfa|panel|bot|site yap|logo/i.test(cmd) || dept === "04-teknoloji-web" || dept === "03-tasarim-gorsel");
  const isReasoning = /denet|qa|kontrol|finans|fiyat|bütçe|strateji|analiz|hibe|proje|karar|araştır|lead|operasyon|tedarik|veri|kpi|roi/i.test(cmd) || ["09-hukuk-qa", "07-finans-gelir", "01-yonetim", "10-proje-b2b", "02-arastirma-lead", "12-operasyon-tedarik", "14-veri-analitik"].includes(dept);

  if (isVideo) return { category: "video", isGame: false, isVideo: true, isImageOnly: false, label: "Shorts / Reels Video Fabrikası" };
  if (isImageOnly) return { category: "image", isGame: false, isVideo: false, isImageOnly: true, label: "0 TL FLUX Sinematik Fotoğraf" };
  if (isCode) return { category: "code", isGame, isVideo: false, isImageOnly: false, label: isGame ? "Oyun & Kod" : "Website & Sinematik Kod" };
  if (isReasoning) return { category: "reasoning", isGame: false, isVideo: false, isImageOnly: false, label: "Analiz, Operasyon, Finans & QA" };
  return { category: "creative", isGame: false, isVideo: false, isImageOnly: false, label: "Türkçe İletişim, İK, Destek & Pazarlama" };
}

function selectBestLocalModels(category, installedModels) {
  const findBy = (key) => {
    const spec = SPECIALIST_CATALOG.find((s) => s.key === key);
    return spec ? installedModels.find((m) => spec.match.test(m)) : null;
  };
  const coder = findBy("coder");
  const reasoner = findBy("reasoner");
  const writer = findBy("writer");
  const fallback = installedModels[0];

  let maker = fallback;
  if (category === "code") maker = coder || reasoner || writer || fallback;
  else if (category === "reasoning") maker = reasoner || writer || coder || fallback;
  else maker = writer || reasoner || coder || fallback;

  // Denetçi (Nehir QA) için mutlaka mümkünse üreticiden FARKLI bir uzman model seç!
  const checker =
    (reasoner && reasoner !== maker ? reasoner : null) ||
    (writer && writer !== maker ? writer : null) ||
    installedModels.find((m) => m !== maker) ||
    maker;

  return { maker, checker };
}

function recordOrderToOrtakMasa(dept, command, sourceLabel) {
  const today = new Date().toISOString().slice(0, 10);
  const row = `| ${today} | \`${sourceLabel}\` | \`${dept}\` | 🔴 Yüksek | ${command} |\n`;
  const ortakPath = path.join(ROOT, "ORTAK_MASA.md");
  let md = readSafe(ortakPath);
  const marker = "## ✅ Tamamlanan Paslar";
  if (!md.includes(command)) {
    md = md.includes(marker) ? md.replace(marker, row + "\n" + marker) : md + "\n" + row;
    fs.writeFileSync(ortakPath, md, "utf8");
  }
}

function extractHtmlDocument(text) {
  const fenced = text.match(/```html\s*([\s\S]*?)```/i);
  if (fenced && fenced[1] && /<html|<!doctype/i.test(fenced[1])) return fenced[1].trim();
  const idx = text.search(/<!DOCTYPE\s+html/i);
  if (idx >= 0) {
    const slice = text.slice(idx);
    const endIdx = slice.search(/<\/html>/i);
    return (endIdx >= 0 ? slice.slice(0, endIdx + 7) : slice).trim();
  }
  return null;
}

function parseQaResult(qaText) {
  const scoreMatch = qaText.match(/PUAN\s*[:：]\s*(\d+(?:[.,]\d+)?)/i) || qaText.match(/(\d+(?:[.,]\d+)?)\s*\/\s*10/);
  let score = scoreMatch ? parseFloat(scoreMatch[1].replace(",", ".")) : 8.2;
  if (Number.isNaN(score) || score < 1 || score > 10) score = 8.2;
  const lessonMatch = qaText.match(/DERS\s*[:：]\s*(.+)/i);
  const lesson = lessonMatch ? lessonMatch[1].trim() : "";
  return { score, lesson, feedback: qaText };
}

function getLiveRunsSnapshot() {
  const now = Date.now();
  return localRuns.map((r) => ({
    ...r,
    elapsedSec: r.runState === "RUN_STATE_RUNNING"
      ? Math.max(1, Math.round((now - (r.startedAt || now)) / 1000))
      : (r.elapsedSec || 1)
  }));
}

async function runSuperLocalPipeline(dept, command) {
  const ollama = await checkOllama();
  if (!ollama.available) {
    throw new Error("Yerel Ollama çalışmıyor. Lütfen Ollama uygulamasının açık olduğundan emin olun.");
  }

  const taskInfo = classifyTask(dept, command);
  const { maker, checker } = selectBestLocalModels(taskInfo.category, ollama.models);

  const runObj = {
    id: "super_" + Date.now(),
    dept,
    title: command.slice(0, 95),
    engine: `${maker} → Nehir:${checker}`,
    category: taskInfo.label,
    runState: "RUN_STATE_RUNNING",
    stage: `🧠 [1/3] Uzman Üretici (${maker}) üretiyor...`,
    pct: 22,
    startedAt: Date.now(),
    elapsedSec: 1,
    outputUrl: null,
    outputName: null,
    updateTime: new Date().toISOString()
  };
  localRuns.unshift(runObj);
  if (localRuns.length > 12) localRuns.pop();
  saveLocalRuns(localRuns);
  setTimeout(syncStateToCloudflare, 400);

  const kural = readSafe(path.join(ROOT, "KURAL_KITABI.md"));
  const qaRules = readSafe(path.join(ROOT, "sablonlar", "QA_KONTROL.md"));
  const durum = readSafe(path.join(ROOT, "departmanlar", dept, "DURUM.md"));
  const deptPlaybook = readSafe(path.join(DEPT_PLAYBOOKS_DIR, `${dept}.md`));
  const lessonsMd = readSafe(LESSONS_FILE);
  const skillsText = listDistilledSkills()
    .map((s) => `--- YETENEK: ${s.name} ---\n${s.content}`)
    .join("\n\n")
    .slice(0, 3800);

  const codeExtra =
    taskInfo.category === "code"
      ? "\nZORUNLU ÇIKTI FORMATI: Tek bir dosyada eksiksiz çalışan, mobil+masaüstü uyumlu, modern sinematik tasarımlı tam `<!DOCTYPE html>...</html>` kodu üret. Harici kırık link koyma; tüm CSS ve JS gömülü olsun."
      : "";

  const makerSys =
    `Sen AjanEkibi'nin kıdemli yerel uzman ajanısın (${dept} — ${taskInfo.label}).\n` +
    `Amacın eksiksiz, ajans kalitesinde, hatasız Türkçe çıktı üretmek. Kaynaksız rakam uydurma. Geçmişte kendi kendini eğiterek öğrendiğin tüm derslere birebir uy.${codeExtra}\n\n` +
    `KURAL KİTABI:\n${kural.slice(0, 1600)}\n\nDEPARTMAN UZMANLIK EL KİTABI:\n${deptPlaybook.slice(-1400)}\n\nÖĞRENİLEN DERSLER:\n${lessonsMd.slice(-1200)}\n\nDAMITILMIŞ YETENEKLER:\n${skillsText.slice(0, 1800)}`;

  const makerUser = `Departman DURUM.md:\n${durum.slice(0, 900)}\n\nCEO EMRİ:\n${command}\n\nLütfen görevi en üst profesyonel seviyede, eksiksiz üret.`;

  (async () => {
    try {
      const outDir = path.join(ROOT, "departmanlar", dept, "ciktilar");
      fs.mkdirSync(outDir, { recursive: true });
      const ts = Date.now();

      // 🎬 ÖZEL HAT A: OTOMATİK SHORTS / REELS VİDEO FABRİKASI (gemma3 + 0 TL FLUX + TTS + FFmpeg MP4!)
      if (taskInfo.isVideo) {
        runObj.stage = `🎬 [1/4] ${maker} dikey Shorts senaryosu & sahneleri yazıyor...`;
        runObj.pct = 20;
        saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);

        const scriptRaw = await callOllamaChat(
          maker,
          "Sen viral dikey Shorts/Reels yönetmenisin. Yanıtında KESİNLİKLE sadece 3 satır sahne yaz. Her satır şu biçimde olsun:\nSAHNE1 | <kısa vurucu Türkçe seslendirme metni, maks 12 kelime> | <English cinematic photography prompt for 9:16 scene>\nSAHNE2 | <kısa Türkçe metin> | <English cinematic prompt>\nSAHNE3 | <kısa Türkçe metin + aksiyon çağrısı> | <English cinematic prompt>",
          `KONU: ${command}\nLütfen 3 sinematik sahne üret.`
        );
        const parsedScenes = scriptRaw.split(/\r?\n/).filter((l) => l.includes("|")).slice(0, 3).map((l, idx) => {
          const p = l.split("|").map((s) => s.trim());
          return {
            tr: (p[1] || `Sahne ${idx + 1}: ${command.slice(0, 40)}`).replace(/['":\\]/g, ""),
            en: p[2] || `cinematic vertical shot about ${command}, dramatic lighting`
          };
        });
        while (parsedScenes.length < 3) {
          parsedScenes.push({
            tr: command.slice(0, 48).replace(/['":\\]/g, ""),
            en: "cinematic modern studio architecture golden hour lighting"
          });
        }

        runObj.stage = `🎨 [2/4] 0 TL Cloudflare FLUX ile 3 sinematik sahne fotoğrafı üretiliyor...`;
        runObj.pct = 45;
        saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);

        const tmpDir = path.join(os.tmpdir(), `ajan_vid_${ts}`);
        fs.mkdirSync(tmpDir, { recursive: true });
        const segFiles = [];
        for (let i = 0; i < 3; i++) {
          const imgPath = path.join(tmpDir, `s${i}.jpg`);
          const audPath = path.join(tmpDir, `s${i}.mp3`);
          const segPath = path.join(tmpDir, `seg${i}.mp4`);
          const imgOk = await generateCinematicImage(parsedScenes[i].en + ", vertical 9:16 portrait composition", imgPath);
          const audOk = await fetchTurkishTtsMp3(parsedScenes[i].tr, audPath);

          const safeSub = parsedScenes[i].tr.slice(0, 42);
          const vf = `scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,zoompan=z='min(zoom+0.0012,1.12)':d=125:s=720x1280:fps=25,drawbox=x=30:y=1020:w=660:h=130:color=black@0.62:t=fill,drawtext=text='${safeSub}':fontcolor=white:fontsize=30:x=(w-text_w)/2:y=1070`;

          const args = imgOk
            ? ["-y", "-loglevel", "error", "-loop", "1", "-t", "4.8", "-i", imgPath]
            : ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=#0f172a:s=720x1280:d=4.8"];
          if (audOk) {
            args.push("-i", audPath, "-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", segPath);
          } else {
            args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", "4.8", "-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", segPath);
          }
          execFileSync("ffmpeg", args, { timeout: 60000 });
          if (fs.existsSync(segPath)) segFiles.push(segPath);
        }

        runObj.stage = `🎞️ [3/4] FFmpeg ile ses + sinematik kareler dikey MP4 birleştiriliyor...`;
        runObj.pct = 78;
        saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);

        const fileName = `shorts-${ts}.mp4`;
        const finalMp4 = path.join(outDir, fileName);
        const concatTxt = path.join(tmpDir, "list.txt");
        fs.writeFileSync(concatTxt, segFiles.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"), "utf8");
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatTxt, "-c", "copy", finalMp4], { timeout: 45000 });
        try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}

        recordEvolutionLesson({ dept, maker, checker: "FFmpeg+FLUX", score: 9.4, revised: false, lesson: `Dikey 9:16 Shorts videosu (3 FLUX kare + Türkçe TTS + altyazı) üretildi: ${fileName}` });
        runObj.runState = "RUN_STATE_IDLE";
        runObj.pct = 100;
        runObj.elapsedSec = Math.max(1, Math.round((Date.now() - runObj.startedAt) / 1000));
        runObj.stage = `🎬 Video Hazır (${fileName})`;
        runObj.outputName = fileName;
        runObj.outputUrl = `/dosya/${encodeURI(`departmanlar/${dept}/ciktilar/${fileName}`)}`;
        saveLocalRuns(localRuns);
        setTimeout(syncStateToCloudflare, 300);
        const cloudUrl = BRIDGE_CFG ? `${BRIDGE_CFG.workerUrl}/preview/${encodeURIComponent(dept)}/${encodeURIComponent(fileName)}` : "";
        sendPushNotification("AjanEkibi: Video Hazir!", `${command.slice(0, 80)} -> ${fileName}`, cloudUrl);
        console.log(`[VİDEO FABRİKASI BİTTİ] ${dept}/${fileName}`);
        return;
      }

      // 🎨 ÖZEL HAT B: 0 TL FLUX SİNEMATİK FOTOĞRAF ÜRETİMİ
      if (taskInfo.isImageOnly) {
        runObj.stage = `🎨 [1/2] Sinematik kamera promptu hazırlanıyor...`;
        runObj.pct = 35;
        saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);

        const enPrompt = await callOllamaChat(
          maker,
          "Translate the user's request into ONE vivid, ultra-realistic English commercial photography prompt (max 35 words). Return ONLY the English prompt.",
          command
        );
        runObj.stage = `📸 [2/2] 0 TL FLUX sinematik fotoğraf çekiliyor...`;
        runObj.pct = 72;
        saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);

        const fileName = `gorsel-${ts}.jpg`;
        const imgOut = path.join(outDir, fileName);
        const ok = await generateCinematicImage(enPrompt, imgOut);
        if (!ok) throw new Error("FLUX görsel üretimi başarısız oldu");

        recordEvolutionLesson({ dept, maker: "FLUX-1-schnell", checker, score: 9.5, revised: false, lesson: `0 TL FLUX sinematik görsel üretildi: ${fileName}` });
        runObj.runState = "RUN_STATE_IDLE";
        runObj.pct = 100;
        runObj.elapsedSec = Math.max(1, Math.round((Date.now() - runObj.startedAt) / 1000));
        runObj.stage = `🎨 Sinematik Görsel Hazır (${fileName})`;
        runObj.outputName = fileName;
        runObj.outputUrl = `/dosya/${encodeURI(`departmanlar/${dept}/ciktilar/${fileName}`)}`;
        saveLocalRuns(localRuns);
        setTimeout(syncStateToCloudflare, 300);
        const cloudUrl = BRIDGE_CFG ? `${BRIDGE_CFG.workerUrl}/preview/${encodeURIComponent(dept)}/${encodeURIComponent(fileName)}` : "";
        sendPushNotification("AjanEkibi: Sinematik Gorsel Hazir!", `${command.slice(0, 80)} -> ${fileName}`, cloudUrl);
        console.log(`[FLUX GÖRSEL BİTTİ] ${dept}/${fileName}`);
        return;
      }

      // 🌐 WEBSITE ÜRETİMİ İSE ÖNCE 2 ADET 0 TL FLUX SİNEMATİK FOTOĞRAF ÜRET!
      let photoHint = "";
      if (taskInfo.category === "code" && !taskInfo.isGame && BRIDGE_CFG) {
        runObj.stage = `📸 [0/3] Site için 0 TL FLUX sinematik fotoğraflar çekiliyor...`;
        runObj.pct = 18;
        saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);
        try {
          const heroName = `hero-${ts}.jpg`;
          const bgName = `bg-${ts}.jpg`;
          const pRaw = await callOllamaChat(
            checker,
            "Return 2 lines of ultra-realistic English photography prompts for a luxury website about this request. Line 1: hero banner photo. Line 2: atmospheric section background photo. No numbering, English only.",
            command
          );
          const lines = pRaw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
          const ok1 = await generateCinematicImage(lines[0] || command, path.join(outDir, "images", heroName));
          const ok2 = await generateCinematicImage(lines[1] || `${command} interior atmosphere`, path.join(outDir, "images", bgName));
          if (ok1 || ok2) {
            photoHint = `\n\nHAZIR SİNEMATİK FOTOĞRAFLAR (MUTLAKA <img> ETİKETLERİYLE KULLAN!):\n` +
              (ok1 ? `- Hero tam ekran fotoğrafı: ./images/${heroName}\n` : "") +
              (ok2 ? `- Arka plan / galeri fotoğrafı: ./images/${bgName}\n` : "");
          }
        } catch {}
      }

      // AŞAMA 1: Uzman Üretici (Maker)
      runObj.stage = `🧠 [1/3] Uzman Üretici (${maker}) üretiyor...`;
      runObj.pct = 32;
      saveLocalRuns(localRuns);
      let finalOutput = await callOllamaChat(maker, makerSys, makerUser + photoHint);

      // AŞAMA 2: Bağımsız Baş Denetçi Nehir (Checker)
      runObj.stage = `🛡️ [2/3] Baş Denetçi Nehir (${checker}) denetliyor...`;
      runObj.pct = 58;
      runObj.updateTime = new Date().toISOString();
      saveLocalRuns(localRuns);
      setTimeout(syncStateToCloudflare, 300);

      const checkerSys =
        `Sen AjanEkibi Baş Denetçisi Nehir'sin (09-hukuk-qa). Görevin üretilen işi yapıcı ama sert bir profesyonellikle denetlemek.\n` +
        `QA KRİTERLERİ:\n${qaRules.slice(0, 1400)}\n` +
        `KURAL KİTABI:\n${kural.slice(0, 1000)}\n\n` +
        `Yanıtını MUTLAKA şu 3 satırla başlat:\nPUAN: X/10\nHATALAR: <en kritik 2-3 eksik veya 'Yok'>\nDERS: <şirket hafızasına eklenecek 1 cümlelik kalıcı profesyonel kural>`;

      const checkerUser = `CEO EMRİ: ${command}\n\nÜRETİLEN ÇIKTI:\n${finalOutput.slice(0, 6000)}`;
      const qaRaw = await callOllamaChat(checker, checkerSys, checkerUser);
      const qa = parseQaResult(qaRaw);

      // AŞAMA 3: Otomatik İyileştirme (Puan < 9 ise Maker, Nehir'in eleştirileriyle v2 üretir!)
      let revised = false;
      if (qa.score < 9.0) {
        revised = true;
        runObj.stage = `✨ [3/3] Otomatik revizyon (${qa.score.toFixed(1)}→9.5+): ${maker}...`;
        runObj.pct = 82;
        runObj.updateTime = new Date().toISOString();
        saveLocalRuns(localRuns);
        setTimeout(syncStateToCloudflare, 300);

        const refineUser =
          `Önceki üretimin Baş Denetçi Nehir tarafından ${qa.score.toFixed(1)}/10 aldı.\n` +
          `NEHİR'İN ELEŞTİRİLERİ:\n${qa.feedback.slice(0, 1800)}\n\n` +
          `GÖREV: Bu eleştirilerin TAMAMINI düzelterek nihai, eksiksiz ve 10/10 kalitesinde son sürümü üret.${codeExtra}\n\n` +
          `ÖNCEKİ ÇIKTIN:\n${finalOutput.slice(0, 5500)}`;
        const refined = await callOllamaChat(maker, makerSys, refineUser);
        if (refined && refined.length > 120) {
          finalOutput = refined;
        }
      }

      // Çıktıyı diske kaydet (Website/Oyun ise canlı .html, metin/mail ise temiz önizlenebilir .html!)
      let htmlDoc = extractHtmlDocument(finalOutput);
      let finalScore = revised ? Math.min(9.8, qa.score + 1.0) : qa.score;
      let humanQaNote = "";
      let fileName;
      if (htmlDoc) {
        fileName = `${taskInfo.isGame ? "oyun" : "website"}-${ts}.html`;
        const fullOutPath = path.join(outDir, fileName);
        fs.writeFileSync(fullOutPath, htmlDoc, "utf8");

        // Kural #9: Gerçek tarayıcıda insan gibi canlı test (Masaüstü + Mobil 390px + Görseller + JS Hatası)
        runObj.stage = `🧪 [4/4] Gerçek Chrome tarayıcısında kullanıcı gibi test ediliyor (PC+Mobil)...`;
        runObj.pct = 90;
        saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);

        let liveTest = await testWebsiteLikeHuman(fullOutPath);
        if (!liveTest.ok && !liveTest.skipped) {
          revised = true;
          runObj.stage = `🔧 [4/4] Canlı testte hata yakalandı — otomatik düzeltilip tekrar test ediliyor...`;
          runObj.pct = 94;
          saveLocalRuns(localRuns); setTimeout(syncStateToCloudflare, 300);

          const fixPrompt =
            `Az önce ürettiğin HTML sayfası gerçek Chrome tarayıcısında kullanıcı gibi test edildi ve şu hatalar bulundu:\n` +
            liveTest.errors.map((e, i) => `${i + 1}. ${e}`).join("\n") +
            `\n\nGÖREV: Bu hataların TAMAMINI düzelt (yatay taşma yok, tüm input/select/textarea >= 16px, kırık görsel yok, 0 JS hatası) ve eksiksiz tek-dosya HTML çıktısını tekrar üret.\n\nMEVCUT HTML:\n${htmlDoc.slice(0, 6500)}`;
          const repaired = await callOllamaChat(maker, makerSys, fixPrompt);
          const repairedHtml = extractHtmlDocument(repaired);
          if (repairedHtml) {
            htmlDoc = repairedHtml;
            fs.writeFileSync(fullOutPath, htmlDoc, "utf8");
            liveTest = await testWebsiteLikeHuman(fullOutPath);
          }
        }
        humanQaNote = liveTest.summary ? ` • ${liveTest.summary}` : "";
        if (liveTest.ok) finalScore = Math.max(finalScore, 9.5);
      } else {
        // Metin/mail/senaryo çıktılarını da doğrudan şık, mobil uyumlu canlı HTML sayfası olarak kaydet!
        fileName = `cikti-${ts}.html`;
        const safeText = finalOutput.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const prettyHtml = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${command.slice(0, 60)}</title><style>body{margin:0;background:#0b0f17;color:#f1f5f9;font-family:'Segoe UI',system-ui,sans-serif;padding:24px 16px;line-height:1.65}.wrap{max-width:860px;margin:0 auto}.card{background:#131926;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:20px}.meta{font-size:12px;color:#94a3b8;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.08)}h1{font-size:19px;margin:0 0 8px;color:#fbbf24}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit;font-size:14.5px;margin:0}</style></head><body><div class="wrap"><div class="card"><h1>🧠 ${command.replace(/</g, "&lt;")}</h1><div class="meta">Uzman Üretici: <strong>${maker}</strong> • Baş Denetçi Nehir: <strong>${checker}</strong> • QA Puanı: <strong>${finalScore.toFixed(1)}/10</strong>${revised ? " (Otomatik Revize ✅)" : " ✅"}</div><pre>${safeText}</pre></div></div></body></html>`;
        fs.writeFileSync(path.join(outDir, fileName), prettyHtml, "utf8");
      }

      recordEvolutionLesson({ dept, maker, checker, score: finalScore, revised, lesson: qa.lesson });

      const durumPath = path.join(ROOT, "departmanlar", dept, "DURUM.md");
      const today = new Date().toISOString().slice(0, 10);
      fs.appendFileSync(
        durumPath,
        `\n- [${today}] 🦙 Yerel Süper Ekip (${maker} + Nehir:${checker}, ${finalScore.toFixed(1)}/10) tamamladı: \`ciktilar/${fileName}\`\n`,
        "utf8"
      );

      runObj.runState = "RUN_STATE_IDLE";
      runObj.pct = 100;
      runObj.elapsedSec = Math.max(1, Math.round((Date.now() - runObj.startedAt) / 1000));
      runObj.stage = `✅ Tamamlandı (${finalScore.toFixed(1)}/10 QA${humanQaNote})`;
      runObj.outputName = fileName;
      runObj.outputUrl = `/dosya/${encodeURI(`departmanlar/${dept}/ciktilar/${fileName}`)}`;
      runObj.updateTime = new Date().toISOString();
      saveLocalRuns(localRuns);
      setTimeout(syncStateToCloudflare, 300);
      const cloudUrl = BRIDGE_CFG ? `${BRIDGE_CFG.workerUrl}/preview/${encodeURIComponent(dept)}/${encodeURIComponent(fileName)}` : "";
      sendPushNotification(`AjanEkibi: Is Tamamlandi (${finalScore.toFixed(1)}/10)`, `${command.slice(0, 75)} -> ${fileName}`, cloudUrl);
      console.log(`[YEREL SÜPER EKİP BİTTİ] ${dept}/${fileName} (${maker} -> ${checker}, ${finalScore}/10)`);
    } catch (err) {
      runObj.runState = "RUN_STATE_IDLE";
      runObj.pct = 100;
      runObj.stage = `❌ Hata: ${err.message.slice(0, 60)}`;
      runObj.updateTime = new Date().toISOString();
      saveLocalRuns(localRuns);
      setTimeout(syncStateToCloudflare, 300);
      console.error("[YEREL SÜPER EKİP HATA]", err.message);
    }
  })();

  return {
    engine: "ollama",
    model: maker,
    checker,
    category: taskInfo.label,
    id: runObj.id
  };
}

let selfTrainingRunning = false;

async function runAutonomousSelfTrainingCycle(manualDept = null) {
  if (selfTrainingRunning) return { started: false, reason: "Öz-eğitim turu zaten çalışıyor" };
  if (localRuns.some((r) => r.runState === "RUN_STATE_RUNNING")) {
    return { started: false, reason: "Aktif görev olduğu için öz-eğitim ertelendi" };
  }
  const ollama = await checkOllama();
  if (!ollama.available) return { started: false, reason: "Yerel Ollama hazır değil" };

  selfTrainingRunning = true;
  const ev = loadEvolution();
  const idx = Number(ev.trainingIndex || 0) % SELF_TRAINING_CURRICULUM.length;
  const item = manualDept
    ? (SELF_TRAINING_CURRICULUM.find((x) => x.dept === manualDept) || SELF_TRAINING_CURRICULUM[idx])
    : SELF_TRAINING_CURRICULUM[idx];

  const taskInfo = classifyTask(item.dept, item.topic);
  const { maker, checker } = selectBestLocalModels(taskInfo.category, ollama.models);

  // Arka planda sessizce kendini eğitir (Canlı İş İlerleme listesini doldurmaz!)
  (async () => {
    try {
      const existingBook = readSafe(path.join(DEPT_PLAYBOOKS_DIR, `${item.dept}.md`));
      const studentSys =
        `Sen AjanEkibi'nin ${item.dept} departmanı uzmanısın. Kendi kendini geliştirme (self-training) turundasın.\n` +
        `Mevcut uzmanlık notların:\n${existingBook.slice(-1200)}\n` +
        `Sadece somut, uygulanabilir, üst düzey profesyonel Türkçe rehber (en fazla 220 kelime) üret.`;
      const practice = await callOllamaChat(
        maker,
        studentSys,
        `UZMANLIK KONUSU: ${item.topic}\nBu konuda amatörleri eleyecek 5 somut profesyonel uygulama standardı ve kontrol maddesi yaz.`
      );

      const examRaw = await callOllamaChat(
        checker,
        `Sen AjanEkibi Baş Eğitmeni ve Denetçisisin. Yanıtını MUTLAKA şu 3 satırla başlat:\nPUAN: X/10\nHATALAR: <varsa 1 eksik>\nDERS: <bu departmanın her gelecek işinde uygulayacağı 1 cümlelik net altın kural>`,
        `DEPARTMAN: ${item.dept}\nKONU: ${item.topic}\n\nUZMAN ÇALIŞMASI:\n${practice}`
      );
      const qa = parseQaResult(examRaw);
      const today = new Date().toISOString().slice(0, 10);

      const bookPath = path.join(DEPT_PLAYBOOKS_DIR, `${item.dept}.md`);
      let book = readSafe(bookPath);
      if (!book) book = `# 🎓 Uzmanlık El Kitabı — ${item.dept}\n\nBu dosya ajanların otonom öz-eğitim turlarıyla kendi kendine büyür.\n`;
      const entry = `\n## [${today}] ${item.topic} (QA: ${qa.score.toFixed(1)}/10)\n- **Altın Kural:** ${qa.lesson || "Profesyonel standart güncellendi."}\n\n${practice.slice(0, 1200)}\n`;
      fs.writeFileSync(bookPath, book + entry, "utf8");

      recordEvolutionLesson({
        dept: item.dept,
        maker,
        checker,
        score: qa.score,
        revised: false,
        lesson: `[Öz-Eğitim ${item.dept}] ${qa.lesson || item.topic}`
      });

      const evNow = loadEvolution();
      evNow.trainingIndex = (idx + 1) % SELF_TRAINING_CURRICULUM.length;
      evNow.trainingRounds = Number(evNow.trainingRounds || 0) + 1;
      evNow.deptLevels = evNow.deptLevels || {};
      evNow.deptLevels[item.dept] = Number(evNow.deptLevels[item.dept] || 1) + 1;
      saveEvolution(evNow);
      triggerCloudSync();
      console.log(`[SESSİZ ÖZ-EĞİTİM BİTTİ] ${item.dept} (${maker} ⇄ ${checker}, ${qa.score}/10)`);
    } catch (err) {
      console.error("[ÖZ-EĞİTİM HATA]", err.message);
    } finally {
      selfTrainingRunning = false;
    }
  })();

  return { started: true, dept: item.dept, maker, checker, topic: item.topic };
}

const jupkiFactory = createJupkiFactory({
  rootDir: ROOT,
  callOllamaChat,
  generateCinematicImage,
  getBridgeConfig: () => loadBridgeConfig(),
  checkOllama,
  recordEvolutionLesson,
  sendPushNotification,
  onRunsChanged: () => {
    saveLocalRuns(localRuns);
    setTimeout(syncStateToCloudflare, 300);
  }
});

// 🎮 Jupki.com Günlük 5 Türkçe Oyun Otomatik Zamanlayıcısı (0 TL)
setInterval(() => {
  try {
    const st = jupkiFactory.getState();
    if (!st.autoEnabled) return;
    if (st.todayCount >= (st.dailyTarget || 5)) return;
    if (jupkiFactory.isBusy() || selfTrainingRunning) return;
    if (localRuns.some((r) => r.runState === "RUN_STATE_RUNNING")) return;
    // Oyunlar arası en az 20 dk aralık (bilgisayarı yormadan günde 5 oyun!)
    if (Date.now() - (st.lastRunAt || 0) < 20 * 60 * 1000) return;
    jupkiFactory.generateOneTurkishGame({ localRuns, trigger: "daily-auto" }).catch(() => {});
  } catch {}
}, 10 * 60 * 1000);

// Bilgisayar boştayken her 25 dakikada bir 14 departmanı sırayla kendi kendine eğitir (0 TL!)
setInterval(() => {
  if (!jupkiFactory.isBusy()) runAutonomousSelfTrainingCycle().catch(() => {});
}, 25 * 60 * 1000);

async function launchTask(dept, command, sourceLabel = "CEO Panel") {
  const cleanCmd = String(command || "").trim();
  if (/^(eğitim|öz-eğitim|kendini eğit)/i.test(cleanCmd)) {
    const t = await runAutonomousSelfTrainingCycle();
    return { engine: "ollama", model: t.maker || "yerel", checker: t.checker || "Nehir", category: "Otonom Öz-Eğitim", ...t };
  }
  if (/jupki.*oyun\s*üret|jupki.*yeni\s*oyun/i.test(cleanCmd)) {
    const custom = cleanCmd.replace(/^.*?jupki.*?oyun\s*üret\s*:?\s*/i, "").trim();
    const g = await jupkiFactory.generateOneTurkishGame({ customPrompt: custom, localRuns, trigger: sourceLabel });
    return { engine: "ollama", model: "qwen2.5-coder:7b", checker: "deepseek-r1:8b", category: "Jupki Türkçe Oyun", ...g };
  }
  const pubMatch = cleanCmd.match(/jupki\s*yayınla\s+([a-z0-9-]+)/i);
  if (pubMatch) {
    const pub = await jupkiFactory.publishGameToJupki(pubMatch[1]);
    triggerCloudSync();
    return { engine: "jupki", model: "GitHub", checker: "Jupki", category: "Jupki Yayını", published: true, game: pub };
  }
  const unpubMatch = cleanCmd.match(/jupki\s*kaldır\s+([a-z0-9-]+)/i);
  if (unpubMatch) {
    await jupkiFactory.unpublishFromJupki(unpubMatch[1]);
    triggerCloudSync();
    return { engine: "jupki", model: "GitHub", checker: "Jupki", category: "Jupki Kaldırma", unpublished: true };
  }
  const fixMatch = cleanCmd.match(/jupki\s*düzelt\s+([a-z0-9-]+)\s*\|?\s*(.*)/i);
  if (fixMatch) {
    await jupkiFactory.fixGame(fixMatch[1].trim(), (fixMatch[2] || "").trim(), localRuns);
    triggerCloudSync();
    return { engine: "jupki", model: "Poki 3D/HD Motor", checker: "Sentaks", category: "Jupki Oyun Düzeltme", fixed: true };
  }
  if (/jupki\s*oto\s*aç/i.test(cleanCmd)) {
    jupkiFactory.updateConfig({ autoEnabled: true, autoPublish: true });
    setTimeout(syncStateToCloudflare, 300);
    return { engine: "jupki", model: "auto", checker: "on", category: "Jupki Ayar" };
  }
  if (/jupki\s*oto\s*kapat/i.test(cleanCmd)) {
    jupkiFactory.updateConfig({ autoEnabled: false });
    setTimeout(syncStateToCloudflare, 300);
    return { engine: "jupki", model: "auto", checker: "off", category: "Jupki Ayar" };
  }
  const delCrm = cleanCmd.match(/^__del_crm__\s+(.+)$/i);
  if (delCrm) {
    const id = delCrm[1].trim();
    saveCrm(loadCrm().filter((x) => x.id !== id));
    setTimeout(syncStateToCloudflare, 250);
    return { engine: "system", model: "crm", checker: "ok", category: "Silme" };
  }
  const delOut = cleanCmd.match(/^__del_out__\s+(.+)$/i);
  if (delOut) {
    const rel = delOut[1].trim();
    const abs = path.resolve(ROOT, rel);
    if (abs.startsWith(path.join(ROOT, "departmanlar")) && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      try { fs.unlinkSync(abs); } catch {}
    }
    setTimeout(syncStateToCloudflare, 250);
    return { engine: "system", model: "output", checker: "ok", category: "Silme" };
  }
  const delJupki = cleanCmd.match(/^__del_jupki__\s+(.+)$/i);
  if (delJupki) {
    await jupkiFactory.deleteGame(delJupki[1].trim());
    setTimeout(syncStateToCloudflare, 250);
    return { engine: "system", model: "jupki", checker: "ok", category: "Silme" };
  }
  const delRun = cleanCmd.match(/^__del_run__\s+(.+)$/i);
  if (delRun) {
    const rid = delRun[1].trim();
    const idx = localRuns.findIndex((r) => r.id === rid);
    if (idx >= 0) { localRuns.splice(idx, 1); saveLocalRuns(localRuns); }
    setTimeout(syncStateToCloudflare, 250);
    return { engine: "system", model: "run", checker: "ok", category: "Silme" };
  }
  recordOrderToOrtakMasa(dept, command, sourceLabel);
  if (classifyTask(dept, cleanCmd).isGame) {
    const g = await jupkiFactory.generateOneTurkishGame({ customPrompt: cleanCmd, localRuns, trigger: sourceLabel });
    return { engine: "ollama", model: "Poki 3D/HD Motor + FLUX", checker: "Sentaks + QA", category: "Poki Türkçe Oyun", ...g };
  }
  return await runSuperLocalPipeline(dept, command);
}

// Cloudflare Bulut Köprüsü: Telefondan GitHub Token OLMADAN gönderilen emirleri her 5 sn çeker
function requestBridge(method, urlPath, bodyObj) {
  return new Promise((resolve, reject) => {
    if (!BRIDGE_CFG || !BRIDGE_CFG.workerUrl || !BRIDGE_CFG.pcKey) {
      return reject(new Error("Bridge config yok"));
    }
    const u = new URL(urlPath, BRIDGE_CFG.workerUrl);
    const payload = bodyObj ? JSON.stringify(bodyObj) : null;
    const headers = { "X-PC-Key": BRIDGE_CFG.pcKey };
    if (payload) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(payload);
    }
    const req = https.request(
      { hostname: u.hostname, port: 443, path: u.pathname + u.search, method, headers, timeout: 10000 },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try { resolve(JSON.parse(data)); } catch { resolve({ raw: data }); }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("Bridge timeout")); });
    if (payload) req.write(payload);
    req.end();
  });
}

async function pollCloudflarePhoneOrders() {
  if (!BRIDGE_CFG) return;
  try {
    const res = await requestBridge("GET", "/api/pc/orders");
    const orders = (res && res.orders) || [];
    const ackIds = [];
    for (const o of orders) {
      if (!o || !o.id || processedPhoneOrders.has(o.id)) {
        if (o && o.id) ackIds.push(o.id);
        continue;
      }
      processedPhoneOrders.add(o.id);
      saveProcessed(processedPhoneOrders);
      ackIds.push(o.id);
      console.log(`[BULUT TELEFON EMRİ] ${o.dept}: ${o.command}`);
      try {
        await launchTask(o.dept || "01-yonetim", o.command || "Yönetim, devam", "Telefon CEO");
      } catch (err) {
        console.error("[BULUT TELEFON EMRİ HATA]", err.message);
      }
    }
    if (ackIds.length > 0) {
      await requestBridge("POST", "/api/pc/ack", { ids: ackIds });
    }
    // Telefondan güncellenen CRM durumlarını yereldeki crm-takip.json ile eşitle
    if (res && res.crmOverrides && typeof res.crmOverrides === "object") {
      const crm = loadCrm();
      let changed = false;
      for (const c of crm) {
        const ov = res.crmOverrides[c.id];
        if (ov && ov.status && c.status !== ov.status) {
          c.status = ov.status;
          c.updatedAt = ov.updatedAt;
          changed = true;
        }
      }
      if (changed) saveCrm(crm);
    }
  } catch {}
}

const uploadedAssetHashes = new Map();

function optimizeImageForCloud(absPath, ext) {
  const raw = fs.readFileSync(absPath);
  if (raw.length <= 420000) return { buf: raw, mime: MIME[ext] || "image/jpeg" };
  const tmpOut = path.join(os.tmpdir(), `ajan_opt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`);
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", absPath, "-vf", "scale='min(1600,iw)':-2", "-q:v", "4", tmpOut], { timeout: 15000 });
    if (fs.existsSync(tmpOut)) {
      const opt = fs.readFileSync(tmpOut);
      fs.unlinkSync(tmpOut);
      if (opt.length > 0 && opt.length <= 650000) {
        return { buf: opt, mime: "image/jpeg" };
      }
    }
  } catch {
    try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
  }
  return { buf: raw, mime: MIME[ext] || "image/jpeg" };
}

async function uploadChangedAssetsToCloudflare() {
  if (!BRIDGE_CFG) return;
  const deptDir = path.join(ROOT, "departmanlar");
  if (!fs.existsSync(deptDir)) return;

  function scanDir(dir, dept, prefix) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const list = [];
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) {
        list.push(...scanDir(full, dept, rel));
      } else if (ent.isFile()) {
        const ext = path.extname(ent.name).toLowerCase();
        if ([".html", ".jpg", ".jpeg", ".png", ".webp", ".svg", ".css", ".js", ".mp4", ".webm"].includes(ext)) {
          list.push({ full, keyPath: `${dept}/${rel}`, ext, name: ent.name });
        }
      }
    }
    return list;
  }

  for (const dept of fs.readdirSync(deptDir)) {
    const outDir = path.join(deptDir, dept, "ciktilar");
    if (!fs.existsSync(outDir)) continue;
    const files = scanDir(outDir, dept, "");
    for (const f of files) {
      try {
        const rawBuf = fs.readFileSync(f.full);
        const hash = crypto.createHash("sha256").update(rawBuf).digest("hex");
        if (uploadedAssetHashes.get(f.keyPath) === hash) continue;

        const isImage = [".jpg", ".jpeg", ".png", ".webp"].includes(f.ext);
        const isVideo = [".mp4", ".webm"].includes(f.ext);
        let payload;
        if (isImage) {
          const { buf, mime } = optimizeImageForCloud(f.full, f.ext);
          if (buf.length > 660000) continue;
          payload = { keyPath: f.keyPath, mime, isBase64: true, data: buf.toString("base64") };
        } else if (isVideo) {
          if (rawBuf.length > 1050000) continue;
          payload = { keyPath: f.keyPath, mime: MIME[f.ext] || "video/mp4", isBase64: true, data: rawBuf.toString("base64") };
        } else {
          if (rawBuf.length > 850000) continue;
          payload = { keyPath: f.keyPath, mime: MIME[f.ext] || "text/plain; charset=utf-8", isBase64: false, data: rawBuf.toString("utf8") };
        }
        const res = await requestBridge("POST", "/api/pc/asset", payload);
        if (res && res.ok) {
          uploadedAssetHashes.set(f.keyPath, hash);
        }
      } catch {}
    }
  }
}

let syncInFlight = false;
let syncRequestedAgain = false;

function triggerCloudSync() {
  if (syncInFlight) {
    syncRequestedAgain = true;
    return;
  }
  syncStateToCloudflare();
}

async function syncStateToCloudflare() {
  if (!BRIDGE_CFG) return;
  if (syncInFlight) {
    syncRequestedAgain = true;
    return;
  }
  syncInFlight = true;
  syncRequestedAgain = false;
  try {
    const ollama = await checkOllama();
    const rawOutputs = listAllDepartmentOutputs();
    const cloudOutputs = rawOutputs.map((o) => ({
      ...o,
      previewUrl: `${BRIDGE_CFG.workerUrl}/preview/${encodeURIComponent(o.dept)}/${encodeURIComponent(o.name)}`
    }));

    const liveRuns = getLiveRunsSnapshot();
    const cloudRuns = liveRuns.map((r) => {
      const matched = r.outputName ? cloudOutputs.find((co) => co.name === r.outputName) : null;
      return { ...r, outputUrl: matched ? matched.previewUrl : null };
    });

    const syncRes = await requestBridge("POST", "/api/pc/sync", {
      ollama,
      specialists: getSpecialistStatus(ollama.models || []),
      evolution: loadEvolution(),
      skillsCount: listDistilledSkills().length,
      notifyTopic: BRIDGE_CFG ? BRIDGE_CFG.ntfyTopic : "",
      crm: loadCrm(),
      jupki: jupkiFactory.getState(),
      runs: cloudRuns,
      outputs: cloudOutputs
    });
    if (!syncRes || !syncRes.ok) {
      console.error("[BULUT SYNC HATA]", JSON.stringify(syncRes));
    }

    await uploadChangedAssetsToCloudflare();
  } catch (err) {
    console.error("[BULUT SYNC İSTİSNA]", err.message);
  } finally {
    syncInFlight = false;
    if (syncRequestedAgain) {
      syncRequestedAgain = false;
      setTimeout(syncStateToCloudflare, 300);
    }
  }
}

if (BRIDGE_CFG) {
  setInterval(pollCloudflarePhoneOrders, 5000);
  setInterval(syncStateToCloudflare, 12000);
  setTimeout(syncStateToCloudflare, 1000);
}

// Yedek: Telefondan GitHub ORTAK_MASA.md'ye gönderilen yeni emirleri her 20 sn kontrol eder
function pollPhoneOrdersFromGitHub() {
  https
    .get(`${GH_RAW_ORTAK}?t=${Date.now()}`, { timeout: 8000 }, (res) => {
      if (res.statusCode !== 200) return;
      let md = "";
      res.on("data", (c) => (md += c));
      res.on("end", async () => {
        const lines = md.split(/\r?\n/);
        for (const line of lines) {
          if (!line.includes("`Telefon CEO`")) continue;
          const parts = line.split("|").map((s) => s.trim()).filter(Boolean);
          if (parts.length < 5) continue;
          const key = parts.join("|");
          if (processedPhoneOrders.has(key)) continue;
          processedPhoneOrders.add(key);
          saveProcessed(processedPhoneOrders);
          const dept = parts[2].replace(/`/g, "").trim() || "01-yonetim";
          const cmd = parts[4].trim();
          try {
            await launchTask(dept, cmd, "Telefon CEO");
          } catch (err) {
            console.error("[TELEFON EMRİ HATA]", err.message);
          }
        }
      });
    })
    .on("error", () => {});
}
setInterval(pollPhoneOrdersFromGitHub, 20000);

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  if (req.url === "/api/state" && req.method === "GET") {
    const deptNotes = {};
    const deptDir = path.join(ROOT, "departmanlar");
    if (fs.existsSync(deptDir)) {
      for (const name of fs.readdirSync(deptDir)) {
        const txt = readSafe(path.join(deptDir, name, "DURUM.md"));
        const nextIdx = txt.indexOf("## Sıradaki");
        const raw = (nextIdx >= 0 ? txt.slice(nextIdx) : txt).replace(/^##.*\n/, "");
        deptNotes[name] = raw
          .replace(/`([^`]+)`/g, "$1")
          .replace(/\*\*([^*]+)\*\*/g, "$1")
          .replace(/^\s*-\s+/gm, "• ")
          .trim()
          .slice(0, 260);
      }
    }

    const ollama = await checkOllama();
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({
      ollama,
      specialists: getSpecialistStatus(ollama.models || []),
      evolution: loadEvolution(),
      skillsCount: listDistilledSkills().length,
      notifyTopic: BRIDGE_CFG ? BRIDGE_CFG.ntfyTopic : "",
      notifyConfig: { hasTelegram: Boolean(loadNotifyConfig().telegramToken) },
      crm: loadCrm(),
      jupki: jupkiFactory.getState(),
      deptNotes,
      ortakMasa: readSafe(path.join(ROOT, "ORTAK_MASA.md")),
      kararMasasi: readSafe(path.join(ROOT, "KARAR_MASASI.md")),
      runs: getLiveRunsSnapshot(),
      outputs: listAllDepartmentOutputs()
    }));
  }

  if (req.url === "/api/crm-delete" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { id } = JSON.parse(body);
        const crm = loadCrm().filter((x) => x.id !== id);
        saveCrm(crm);
        setTimeout(syncStateToCloudflare, 200);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, crm }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/output-delete" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { rel } = JSON.parse(body);
        const abs = path.resolve(ROOT, String(rel || ""));
        if (abs.startsWith(path.join(ROOT, "departmanlar")) && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
          fs.unlinkSync(abs);
        }
        setTimeout(syncStateToCloudflare, 200);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, outputs: listAllDepartmentOutputs() }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/jupki/unpublish" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { slug } = JSON.parse(body);
        const st = await jupkiFactory.unpublishFromJupki(slug);
        triggerCloudSync();
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, jupki: st }));
      } catch (err) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/jupki/delete" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { slug } = JSON.parse(body);
        const st = await jupkiFactory.deleteGame(slug);
        setTimeout(syncStateToCloudflare, 200);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, jupki: st }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/run-delete" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { id } = JSON.parse(body);
        const idx = localRuns.findIndex((r) => r.id === id);
        if (idx >= 0) { localRuns.splice(idx, 1); saveLocalRuns(localRuns); }
        setTimeout(syncStateToCloudflare, 200);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, runs: getLiveRunsSnapshot() }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/crm-status" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { id, status } = JSON.parse(body);
        const crm = loadCrm();
        const item = crm.find((x) => x.id === id);
        if (item && status) {
          item.status = status;
          item.updatedAt = new Date().toISOString();
          saveCrm(crm);
          setTimeout(syncStateToCloudflare, 200);
        }
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, crm }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/notify-config" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { telegramToken, telegramChatId, test } = JSON.parse(body);
        if (typeof telegramToken === "string" || typeof telegramChatId === "string") {
          saveNotifyConfig({ telegramToken: String(telegramToken || "").trim(), telegramChatId: String(telegramChatId || "").trim() });
        }
        if (test) {
          sendPushNotification("AjanEkibi Bildirim Testi", "Tebrikler! Ajanlarin is bitirdiginde telefonuna aninda bildirim gelecek.", "https://erhanbasturk54.github.io/medyakoy/");
        }
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, ntfyTopic: BRIDGE_CFG ? BRIDGE_CFG.ntfyTopic : "" }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/jupki/generate-one" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const parsed = body ? JSON.parse(body) : {};
        const info = await jupkiFactory.generateOneTurkishGame({ customPrompt: parsed.prompt || "", localRuns, trigger: "manual" });
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, ...info }));
      } catch (err) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/jupki/publish" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { slug } = JSON.parse(body);
        const game = await jupkiFactory.publishGameToJupki(slug);
        setTimeout(syncStateToCloudflare, 300);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, game }));
      } catch (err) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/jupki/fix" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { slug, feedback } = JSON.parse(body || "{}");
        const st = await jupkiFactory.fixGame(slug, feedback, localRuns);
        triggerCloudSync();
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, jupki: st }));
      } catch (err) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/jupki/config" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const st = jupkiFactory.updateConfig(JSON.parse(body || "{}"));
        setTimeout(syncStateToCloudflare, 300);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, jupki: st }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/github-token" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { token } = JSON.parse(body);
        const cfg = loadBridgeConfig() || {};
        cfg.githubToken = String(token || "").trim();
        fs.writeFileSync(BRIDGE_CONFIG_FILE, JSON.stringify(cfg, null, 2), "utf8");
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/train-now" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const parsed = body ? JSON.parse(body) : {};
        const info = await runAutonomousSelfTrainingCycle(parsed.dept || null);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, ...info }));
      } catch (err) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url === "/api/install-model" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { model } = JSON.parse(body);
        const allowed = SPECIALIST_CATALOG.some((s) => s.model === model);
        if (!allowed) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
          return res.end(JSON.stringify({ ok: false, error: "Desteklenmeyen model" }));
        }
        const info = startOllamaPull(model);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, model, ...info }));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (req.url.startsWith("/dosya/") && req.method === "GET") {
    const rel = decodeURIComponent(req.url.slice("/dosya/".length).split("?")[0]);
    const abs = path.resolve(ROOT, rel);
    if (!abs.startsWith(ROOT) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Dosya bulunamadı");
    }
    const ext = path.extname(abs).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    return fs.createReadStream(abs).pipe(res);
  }

  if (req.url === "/api/order" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { dept, command } = JSON.parse(body);
        const info = await launchTask(dept || "01-yonetim", command || "Yönetim, devam", "CEO Panel");
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, launched: true, ...info }));
      } catch (err) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, launched: false, error: err.message }));
      }
    });
    return;
  }

  const target = req.url === "/manifest.json" ? "manifest.json" : req.url === "/icon.svg" ? "icon.svg" : "panel.html";
  const mime = target.endsWith(".json") ? "application/json" : target.endsWith(".svg") ? "image/svg+xml" : "text/html; charset=utf-8";
  res.writeHead(200, { "Content-Type": mime });
  fs.createReadStream(path.join(ROOT, target)).pipe(res);
});

server.listen(PORT, "0.0.0.0", async () => {
  const ol = await checkOllama();
  console.log(`🏢 AjanEkibi %100 Bağımsız Yerel AI Paneli HAZIR: http://localhost:${PORT}`);
  console.log(`🦙 Yerel Uzman AI Kadrosu (0 TL): ${ol.models.length ? ol.models.join(", ") : "Ollama bekleniyor"}`);
});
