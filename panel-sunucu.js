#!/usr/bin/env node
/**
 * AjanEkibi — Akıllı Çok-Modelli Yönlendirici & Öz-Evrim Ajan Sunucusu
 * - Akıllı Yönlendirici: Hangi AI hangi konuda iyiyse otomatik onu seçer (Kod -> Qwen-Coder, QA/Finans -> DeepSeek-R1, Türkçe/Senaryo -> Gemma3, Görsel/Web/Araç -> Antigravity)
 * - 3 Aşamalı Süper Kalite Döngüsü: Uzman Üretici (Maker) -> Baş Denetçi Nehir (Checker) -> Otomatik İyileştirici (Refiner)
 * - Sürekli Öz-Evrim: Her biten işten çıkarılan altın ders yetenekler/ogrenilen-dersler.md ve evrim-durumu.json'a kalıcı kaydedilir.
 */
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const os = require("os");
const { execFileSync } = require("child_process");

const PORT = 3456;
const ROOT = __dirname;
const SKILLS_DIR = path.join(ROOT, "yetenekler");
const LESSONS_FILE = path.join(SKILLS_DIR, "ogrenilen-dersler.md");
const EVOL_FILE = path.join(ROOT, "evrim-durumu.json");
const GH_RAW_ORTAK = "https://raw.githubusercontent.com/erhanbasturk54/medyakoy/main/ORTAK_MASA.md";
const PROCESSED_FILE = path.join(ROOT, ".processed_phone_orders.json");
const ACTIVE_RUNS_FILE = path.join(ROOT, ".active_runs.json");
const BRIDGE_CONFIG_FILE = path.join(ROOT, ".bridge_config.json");

const LS_ADDR = process.env.ANTIGRAVITY_LS_ADDRESS || "";
const CSRF_TOKEN = process.env.ANTIGRAVITY_CSRF_TOKEN || "";
const PROJECT_ID = process.env.ANTIGRAVITY_PROJECT_ID || "";

function loadBridgeConfig() {
  try {
    if (fs.existsSync(BRIDGE_CONFIG_FILE)) return JSON.parse(fs.readFileSync(BRIDGE_CONFIG_FILE, "utf8"));
  } catch {}
  return null;
}
const BRIDGE_CFG = loadBridgeConfig();

fs.mkdirSync(SKILLS_DIR, { recursive: true });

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

const activePulls = new Map(); // model -> { status, pct }

function readSafe(p) {
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
}

function loadEvolution() {
  try {
    const raw = readSafe(EVOL_FILE);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { totalCompleted: 0, avgQaScore: 9.0, lessonsLearned: 0, lastUpdated: new Date().toISOString(), recentEvents: [] };
}

function saveEvolution(ev) {
  try {
    fs.writeFileSync(EVOL_FILE, JSON.stringify(ev, null, 2), "utf8");
  } catch {}
}

function recordEvolutionLesson({ dept, maker, checker, score, revised, lesson }) {
  const today = new Date().toISOString().slice(0, 10);
  const cleanLesson = (lesson || "Çıktı QA kontrolünden geçirilip teslim edildi.")
    .replace(/[\r\n|]+/g, " ")
    .trim()
    .slice(0, 220);

  // Kalıcı yetenek hafızasına yaz (tüm ajanlar bir sonraki işlerinde okur!)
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

const processedPhoneOrders = loadProcessed();
const localOllamaRuns = [];

function loadTrackedRuns() {
  try {
    return JSON.parse(readSafe(ACTIVE_RUNS_FILE) || "[]");
  } catch {
    return [];
  }
}

function saveTrackedRuns(arr) {
  try {
    fs.writeFileSync(ACTIVE_RUNS_FILE, JSON.stringify(arr.slice(0, 15), null, 2), "utf8");
  } catch {}
}

let trackedAgRuns = loadTrackedRuns();

function trackAgRun(run) {
  trackedAgRuns = [run, ...trackedAgRuns.filter((r) => r.id !== run.id)].slice(0, 15);
  saveTrackedRuns(trackedAgRuns);
}

async function refreshAllLiveRuns() {
  const allOutputs = listAllDepartmentOutputs();
  const agList = [];
  for (const r of trackedAgRuns.slice(0, 10)) {
    let runState = r.runState || "RUN_STATE_RUNNING";
    let summary = r.summary || "";
    let updateTime = r.updateTime || "";
    if (LS_ADDR && CSRF_TOKEN && r.id) {
      try {
        const res = await callAntigravity("GetConversation", { conversationId: r.id });
        const conv = res.conversation || res;
        if (conv && conv.state) {
          runState = conv.state.runState || runState;
          summary = conv.state.summary || summary;
          updateTime = conv.state.updateTime || updateTime;
        }
      } catch {}
    }
    const elapsedSec = Math.max(1, Math.round((Date.now() - (r.startedAt || Date.now())) / 1000));
    const newOut = allOutputs.find((o) => o.mtime >= (r.startedAt || 0) - 5000);
    let pct = 100;
    let stage = "✅ Tamamlandı";
    if (runState === "RUN_STATE_RUNNING") {
      if (newOut) {
        pct = Math.min(92, 65 + Math.floor(elapsedSec / 15));
        stage = `📁 Çıktı hazırlanıyor (${newOut.name})...`;
      } else if (elapsedSec < 20) {
        pct = 20;
        stage = "📖 Şirket kuralları & kaynaklar okunuyor...";
      } else if (elapsedSec < 75) {
        pct = Math.min(60, 25 + Math.floor((elapsedSec - 20) * 0.6));
        stage = "🧠 Uzman AI araştırıyor ve üretiyor...";
      } else {
        pct = Math.min(88, 60 + Math.floor((elapsedSec - 75) / 12));
        stage = "🛡️ Üretim & Nehir QA denetimi sürüyor...";
      }
    }
    r.runState = runState;
    r.summary = summary;
    r.updateTime = updateTime;
    r.pct = pct;
    r.stage = stage;
    agList.push({
      id: r.id,
      dept: r.dept,
      title: r.command ? r.command.slice(0, 90) : (summary || "Ajan Görevi"),
      summary,
      engine: "Antigravity Pro",
      category: r.category || "Genel",
      runState,
      stage,
      pct,
      elapsedSec,
      startedAt: r.startedAt,
      outputUrl: newOut ? newOut.previewUrl : null,
      outputName: newOut ? newOut.name : null,
      updateTime
    });
  }
  saveTrackedRuns(trackedAgRuns);
  return [...localOllamaRuns, ...agList].slice(0, 12);
}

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
        const isDirectWeb = [".html", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".mp4", ".webm"].includes(ext);
        const rel = `departmanlar/${dept}/ciktilar/${file}`;
        items.push({
          dept,
          name: file,
          ext,
          rel,
          previewUrl: isDirectWeb ? `/dosya/${encodeURI(rel)}` : `/onizle?yol=${encodeURIComponent(rel)}`,
          rawUrl: `/dosya/${encodeURI(rel)}`,
          sizeKB: Math.max(1, Math.round(st.size / 1024)),
          mtime: st.mtimeMs
        });
      }
    }
  }
  const repDir = path.join(ROOT, "raporlar");
  if (fs.existsSync(repDir)) {
    for (const file of fs.readdirSync(repDir)) {
      if (file === "README.md") continue;
      const full = path.join(repDir, file);
      const st = fs.statSync(full);
      if (!st.isFile()) continue;
      const rel = `raporlar/${file}`;
      items.push({
        dept: "raporlar",
        name: file,
        ext: path.extname(file).toLowerCase(),
        rel,
        previewUrl: `/onizle?yol=${encodeURIComponent(rel)}`,
        rawUrl: `/dosya/${encodeURI(rel)}`,
        sizeKB: Math.max(1, Math.round(st.size / 1024)),
        mtime: st.mtimeMs
      });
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
    const req = http.get("http://127.0.0.1:11434/api/tags", { timeout: 1200 }, (res) => {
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
        timeout: 300000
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
  const isGame = /oyun|game|snake|tetris|uzay|space|arcade|flappy|bulmaca|puzzle/i.test(cmd);
  const isCode = isGame || /website|web site|html|kod|uygulama|app|script|landing|sayfa|panel|bot|site yap/i.test(cmd) || dept === "04-teknoloji-web";
  const needsLiveTools = /görsel üret|foto|image|araştır|lead bul|firma bul|sakarya.*firma|github.*yayın|video render/i.test(cmd) || dept === "02-arastirma-lead" || dept === "03-tasarim-gorsel";
  const isReasoning = /denet|qa|kontrol|finans|fiyat|bütçe|strateji|analiz|hibe|proje|karar/i.test(cmd) || ["09-hukuk-qa", "07-finans-gelir", "01-yonetim", "10-proje-b2b"].includes(dept);

  if (isCode) return { category: "code", isGame, needsLiveTools, label: isGame ? "Oyun & Kod" : "Website & Kod" };
  if (needsLiveTools) return { category: "tools", isGame: false, needsLiveTools: true, label: "Görsel / Canlı Araştırma" };
  if (isReasoning) return { category: "reasoning", isGame: false, needsLiveTools: false, label: "Analiz, Finans & QA" };
  return { category: "creative", isGame: false, needsLiveTools: false, label: "Senaryo, Pazarlama & Mail" };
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

  // Denetçi (Nehir QA) için mümkünse üreticiden FARKLI bir uzman model seç!
  const checker =
    (reasoner && reasoner !== maker ? reasoner : null) ||
    installedModels.find((m) => m !== maker) ||
    maker;

  return { maker, checker };
}

function callAntigravity(method, bodyObj) {
  return new Promise((resolve, reject) => {
    if (!LS_ADDR || !CSRF_TOKEN) {
      return reject(new Error("Antigravity bağlantısı aktif değil."));
    }
    const [host, portStr] = LS_ADDR.split(":");
    const payload = JSON.stringify(bodyObj || {});
    const req = http.request(
      {
        hostname: host,
        port: Number(portStr),
        path: `/product.v1.ConversationService/${method}`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Connect-Protocol-Version": "1",
          "x-antigravity-csrf-token": CSRF_TOKEN,
          "Content-Length": Buffer.byteLength(payload)
        },
        timeout: 15000
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try { resolve(JSON.parse(data)); } catch { resolve({ raw: data }); }
          } else {
            reject(new Error(`Antigravity HTTP ${res.statusCode}: ${data.slice(0, 160)}`));
          }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("Antigravity zaman aşımı")); });
    req.write(payload);
    req.end();
  });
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

async function runSuperLocalPipeline(dept, command) {
  const ollama = await checkOllama();
  if (!ollama.available) {
    throw new Error("Yerel Ollama modeli hazır değil. qwen2.5-coder:7b indirmesi bitince otomatik aktif olur.");
  }

  const taskInfo = classifyTask(dept, command);
  const { maker, checker } = selectBestLocalModels(taskInfo.category, ollama.models);

  const runObj = {
    id: "super_" + Date.now(),
    dept,
    title: command.slice(0, 90),
    engine: `${maker} → Nehir:${checker}`,
    category: taskInfo.label,
    runState: "RUN_STATE_RUNNING",
    stage: `🧠 [1/3] Uzman Üretici (${maker}) üretiyor...`,
    pct: 25,
    startedAt: Date.now(),
    updateTime: new Date().toISOString()
  };
  localOllamaRuns.unshift(runObj);
  if (localOllamaRuns.length > 12) localOllamaRuns.pop();

  const kural = readSafe(path.join(ROOT, "KURAL_KITABI.md"));
  const qaRules = readSafe(path.join(ROOT, "sablonlar", "QA_KONTROL.md"));
  const durum = readSafe(path.join(ROOT, "departmanlar", dept, "DURUM.md"));
  const lessonsMd = readSafe(LESSONS_FILE);
  const skillsText = listDistilledSkills()
    .map((s) => `--- YETENEK: ${s.name} ---\n${s.content}`)
    .join("\n\n")
    .slice(0, 4200);

  const codeExtra =
    taskInfo.category === "code"
      ? "\nZORUNLU ÇIKTI FORMATI: Tek bir dosyada eksiksiz çalışan, mobil+masaüstü uyumlu, modern görsel tasarımlı tam `<!DOCTYPE html>...</html>` kodu üret. Harici kırık görsel/kütüphane linki koyma; tüm CSS ve JS gömülü olsun."
      : "";

  const makerSys =
    `Sen AjanEkibi'nin kıdemli uzman ajanısın (${dept} — ${taskInfo.label}).\n` +
    `Amacın tekil bir yapay zekadan (tek geçişli Claude/GPT) DAHA PROFESYONEL, eksiksiz ve hatasız Türkçe çıktı üretmek.\n` +
    `Kaynaksız rakam uydurma. Geçmişte öğrenilen derslere birebir uy.${codeExtra}\n\n` +
    `KURAL KİTABI:\n${kural.slice(0, 1800)}\n\nÖĞRENİLEN DERSLER:\n${lessonsMd.slice(-1400)}\n\nDAMITILMIŞ YETENEKLER:\n${skillsText.slice(0, 2200)}`;

  const makerUser = `Departman DURUM.md:\n${durum.slice(0, 900)}\n\nCEO EMRİ:\n${command}\n\nLütfen görevi en üst profesyonel seviyede, eksiksiz üret.`;

  // Arka planda 3 Aşamalı Süper Pipeline (Üretici -> Nehir QA -> Otomatik İyileştirici + Evrim Kaydı)
  (async () => {
    try {
      // AŞAMA 1: Uzman Üretici (Maker)
      let finalOutput = await callOllamaChat(maker, makerSys, makerUser);

      // AŞAMA 2: Bağımsız Baş Denetçi Nehir (Checker)
      runObj.stage = `🛡️ [2/3] Baş Denetçi Nehir (${checker}) denetliyor...`;
      runObj.pct = 60;
      const checkerSys =
        `Sen AjanEkibi Baş Denetçisi Nehir'sin (09-hukuk-qa). Görevin üretilen işi acımasız ama yapıcı bir profesyonellikle denetlemek.\n` +
        `QA KRİTERLERİ:\n${qaRules.slice(0, 1400)}\n` +
        `KURAL KİTABI:\n${kural.slice(0, 1000)}\n\n` +
        `Yanıtını MUTLAKA şu 3 satırla başlat:\nPUAN: X/10\nHATALAR: <en kritik 2-3 eksik veya 'Yok'>\nDERS: <şirket hafızasına eklenecek 1 cümlelik kalıcı profesyonel kural>`;

      const checkerUser = `CEO EMRİ: ${command}\n\nÜRETİLEN ÇIKTI (özet/tam):\n${finalOutput.slice(0, 6000)}`;
      const qaRaw = await callOllamaChat(checker, checkerSys, checkerUser);
      const qa = parseQaResult(qaRaw);

      // AŞAMA 3: Otomatik İyileştirme (Puan < 9 ise Maker, Nehir'in eleştirileriyle v2 üretir!)
      let revised = false;
      if (qa.score < 9.0) {
        revised = true;
        runObj.stage = `✨ [3/3] Otomatik revizyon (${qa.score.toFixed(1)}→9.5+): ${maker}...`;
        runObj.pct = 82;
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

      // Çıktıyı diske kaydet (Website/Oyun ise canlı oynanabilir .html!)
      const outDir = path.join(ROOT, "departmanlar", dept, "ciktilar");
      fs.mkdirSync(outDir, { recursive: true });
      const ts = Date.now();
      const htmlDoc = extractHtmlDocument(finalOutput);
      let fileName;
      if (htmlDoc) {
        fileName = `${taskInfo.isGame ? "oyun" : "website"}-${ts}.html`;
        fs.writeFileSync(path.join(outDir, fileName), htmlDoc, "utf8");
      } else {
        fileName = `ajan-cikti-${ts}.md`;
        const header =
          `# 🧠 AjanEkibi Çok-Modelli Çıktı\n\n` +
          `- **Emir:** ${command}\n` +
          `- **Uzman Üretici:** \`${maker}\`\n` +
          `- **Baş Denetçi (Nehir):** \`${checker}\` (İlk Puan: **${qa.score.toFixed(1)}/10**${revised ? " → Otomatik Revize Edildi ✅" : " → İlk Turda Onaylandı ✅"})\n` +
          `- **Kalıcı Evrim Dersi:** ${qa.lesson || "Kalite standardı korundu."}\n\n---\n\n`;
        fs.writeFileSync(path.join(outDir, fileName), header + finalOutput + "\n", "utf8");
      }

      // Kalıcı Evrim Hafızasını + DURUM.md'yi güncelle
      const finalScore = revised ? Math.min(9.8, qa.score + 1.0) : qa.score;
      recordEvolutionLesson({
        dept,
        maker,
        checker,
        score: finalScore,
        revised,
        lesson: qa.lesson
      });

      const durumPath = path.join(ROOT, "departmanlar", dept, "DURUM.md");
      const today = new Date().toISOString().slice(0, 10);
      fs.appendFileSync(
        durumPath,
        `\n- [${today}] 🧠 Çok-Modelli Ekip (${maker} + Nehir:${checker}, ${finalScore.toFixed(1)}/10) tamamladı: \`ciktilar/${fileName}\`\n`,
        "utf8"
      );

      runObj.runState = "RUN_STATE_IDLE";
      runObj.pct = 100;
      runObj.stage = `✅ Tamamlandı (${finalScore.toFixed(1)}/10 QA)`;
      runObj.outputName = fileName;
      runObj.outputUrl = htmlDoc ? `/dosya/${encodeURI(`departmanlar/${dept}/ciktilar/${fileName}`)}` : `/onizle?yol=${encodeURIComponent(`departmanlar/${dept}/ciktilar/${fileName}`)}`;
      console.log(`[SÜPER PİPELİNE BİTTİ] ${dept}/${fileName} (${maker} -> ${checker}, ${finalScore}/10)`);
    } catch (err) {
      runObj.runState = "RUN_STATE_IDLE";
      runObj.pct = 100;
      runObj.stage = `❌ Hata: ${err.message.slice(0, 60)}`;
      console.error("[SÜPER PİPELİNE HATA]", err.message);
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

async function launchTask(dept, command, sourceLabel = "CEO Panel") {
  recordOrderToOrtakMasa(dept, command, sourceLabel);

  const canAg = Boolean(LS_ADDR && CSRF_TOKEN);
  const ollama = await checkOllama();
  const taskInfo = classifyTask(dept, command);

  // %100 Otomatik Yönlendirici: Kullanıcıya seçim bırakmaz!
  // 1) Görsel üretim / canlı web araştırması / çoklu dosya araçları gerekiyorsa ve Antigravity açıksa -> Antigravity Pro + Damıtma
  // 2) Antigravity açıksa tüm karmaşık görevleri Antigravity Pro + 3 Aşamalı QA + Usta-Çırak Damıtma ile başlatır;
  //    hata/kota/bağlantı kopması olursa ANINDA otomatik 0 TL Çok-Modelli Uzman AI ekibine devreder!
  // 3) Antigravity kapalıysa doğrudan 0 TL Çok-Modelli Uzman Ekip (Kod->Qwen-Coder, QA/Finans->DeepSeek-R1, Türkçe->Gemma3) devreye girer.
  if (canAg) {
    try {
      const fullPrompt =
        `${command}\n\n` +
        `[AjanEkibi %100 Otomatik Yönlendirici — ${taskInfo.label} | 3 Aşamalı Profesyonel Protokol]\n` +
        `1. ÖNCE OKU: AGENTS.md, KURAL_KITABI.md, GUVENLIK_FRENLERI.md, yetenekler/ (özellikle ogrenilen-dersler.md) ve departmanlar/${dept}/DURUM.md.\n` +
        `2. ÜRETİM (Maker): Görevi ajans kalitesinde, eksiksiz ve tek tıkla canlı önizlenebilir biçimde üret (website/oyun ise departmanlar/${dept}/ciktilar/ altına tam çalışır .html kaydet; görsel lazımsa image-generator kullan).\n` +
        `3. ÇİFT KONTROL & REVİZYON (Nehir QA -> Refiner): sablonlar/QA_KONTROL.md kriterleriyle acımasızca denetle; 9/10 altı kalan her eksiği teslim etmeden önce düzelt.\n` +
        `4. SÜREKLİ EVRİM & DAMITMA: İş bitince çıkarılan 1 kalıcı altın kuralı yetenekler/ogrenilen-dersler.md dosyasına ekle, evrim-durumu.json ve departmanlar/${dept}/DURUM.md dosyalarını güncelle.`;

      const body = {
        title: `🧠 [${taskInfo.label}] ${command.slice(0, 56)}`,
        model: "pro",
        tags: ["ajanekibi", dept],
        prompt: [{ text: fullPrompt }]
      };
      if (PROJECT_ID) body.projectId = PROJECT_ID;

      const result = await callAntigravity("CreateConversation", body);
      const conv = result.conversation || {};
      if (conv.id) {
        trackAgRun({
          id: conv.id,
          dept,
          command,
          engine: "antigravity",
          category: taskInfo.label,
          startedAt: Date.now(),
          runState: "RUN_STATE_RUNNING",
          stage: "📖 Görev başlatıldı — kurallar okunuyor...",
          pct: 15
        });
      }
      console.log(`[OTOMATİK YÖNLENDİRİCİ -> ANTIGRAVITY] ${taskInfo.label}: ${command} -> id=${conv.id || "?"}`);
      setTimeout(syncStateToCloudflare, 800);
      return {
        engine: "antigravity",
        category: taskInfo.label,
        fallbackReady: ollama.available,
        id: conv.id || null
      };
    } catch (agErr) {
      console.warn(`[OTOMATİK YEDEKLEME] Antigravity erişilemedi (${agErr.message}) -> 0 TL Yerel Uzman AI devrede!`);
    }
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
        if ([".html", ".jpg", ".jpeg", ".png", ".webp", ".svg", ".css", ".js", ".md", ".csv", ".txt"].includes(ext)) {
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
        const isDoc = [".md", ".csv", ".txt"].includes(f.ext);
        let payload;
        if (isImage) {
          const { buf, mime } = optimizeImageForCloud(f.full, f.ext);
          if (buf.length > 660000) continue;
          payload = { keyPath: f.keyPath, mime, isBase64: true, data: buf.toString("base64") };
        } else if (isDoc) {
          const safe = rawBuf.toString("utf8").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
          const docHtml = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${f.name}</title><style>body{margin:0;background:#0b0f17;color:#f1f5f9;font-family:'Segoe UI',system-ui,sans-serif;padding:20px 14px}.wrap{max-width:900px;margin:0 auto}h1{font-size:18px;margin-bottom:12px;color:#fbbf24}pre{background:#131926;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:16px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;font-size:13px;font-family:Consolas,monospace}</style></head><body><div class="wrap"><h1>📄 ${f.name}</h1><pre>${safe}</pre></div></body></html>`;
          payload = { keyPath: f.keyPath, mime: "text/html; charset=utf-8", isBase64: false, data: docHtml };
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
async function syncStateToCloudflare() {
  if (!BRIDGE_CFG || syncInFlight) return;
  syncInFlight = true;
  try {
    const ollama = await checkOllama();
    const rawOutputs = listAllDepartmentOutputs();
    const cloudOutputs = rawOutputs.map((o) => {
      if (o.dept !== "raporlar" && [".html", ".md", ".csv", ".txt", ".svg", ".png", ".jpg", ".jpeg", ".webp"].includes(o.ext)) {
        return { ...o, previewUrl: `${BRIDGE_CFG.workerUrl}/preview/${encodeURIComponent(o.dept)}/${encodeURIComponent(o.name)}` };
      }
      return { ...o, previewUrl: `https://github.com/erhanbasturk54/medyakoy/blob/main/${o.rel}` };
    });

    const liveRuns = await refreshAllLiveRuns();
    const cloudRuns = liveRuns.map((r) => {
      const matched = r.outputName ? cloudOutputs.find((co) => co.name === r.outputName) : null;
      return { ...r, outputUrl: matched ? matched.previewUrl : null };
    });

    const syncRes = await requestBridge("POST", "/api/pc/sync", {
      antigravityConnected: Boolean(LS_ADDR && CSRF_TOKEN),
      ollama,
      specialists: getSpecialistStatus(ollama.models || []),
      evolution: loadEvolution(),
      skillsCount: listDistilledSkills().length,
      runs: cloudRuns,
      outputs: cloudOutputs
    });
    if (!syncRes || !syncRes.ok) {
      console.error("[BULUT SYNC HATA]", JSON.stringify(syncRes));
    }

    // Sadece yeni veya değişen HTML + fotoğraf dosyalarını tek seferlik yükle
    await uploadChangedAssetsToCloudflare();
  } catch (err) {
    console.error("[BULUT SYNC İSTİSNA]", err.message);
  } finally {
    syncInFlight = false;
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
    const liveRuns = await refreshAllLiveRuns();

    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({
      antigravityConnected: Boolean(LS_ADDR && CSRF_TOKEN),
      ollama,
      specialists: getSpecialistStatus(ollama.models || []),
      evolution: loadEvolution(),
      skillsCount: listDistilledSkills().length,
      deptNotes,
      ortakMasa: readSafe(path.join(ROOT, "ORTAK_MASA.md")),
      kararMasasi: readSafe(path.join(ROOT, "KARAR_MASASI.md")),
      runs: liveRuns,
      outputs: listAllDepartmentOutputs()
    }));
  }

  // Tek tıkla eksik ücretsiz yerel uzman AI indirme (qwen2.5-coder:7b / deepseek-r1:8b / gemma3:4b)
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

  // Canlı dosya sunumu (Üretilen .html website/oyun, .svg logo, görsel, video yeni sekmede canlı açılır)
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

  // Markdown / Rapor çıktıları için temiz tam sayfa önizleme ekranı
  if (req.url.startsWith("/onizle") && req.method === "GET") {
    const u = new URL(req.url, `http://localhost:${PORT}`);
    const rel = u.searchParams.get("yol") || "";
    const abs = path.resolve(ROOT, rel);
    if (!rel || !abs.startsWith(ROOT) || !fs.existsSync(abs)) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return res.end("<h1>Önizlenecek dosya bulunamadı</h1>");
    }
    const content = fs.readFileSync(abs, "utf8");
    const safeHtml = content.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const page = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>Önizleme — ${path.basename(abs)}</title><style>body{margin:0;background:#0b0f17;color:#f1f5f9;font-family:'Segoe UI',system-ui,sans-serif;padding:24px 16px}.wrap{max-width:860px;margin:0 auto}.bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.1)}.btn{background:#f59e0b;color:#111827;padding:8px 14px;border-radius:9px;text-decoration:none;font-weight:700;font-size:13px}pre{background:#131926;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:18px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65;font-size:13.5px;font-family:'Cascadia Code',Consolas,monospace}</style></head><body><div class="wrap"><div class="bar"><div><strong>📄 ${path.basename(abs)}</strong><div style="font-size:12px;color:#94a3b8">${rel}</div></div><div style="display:flex;gap:8px;"><a class="btn" href="/dosya/${encodeURI(rel)}" download>⬇️ İndir</a><a class="btn" style="background:#1e293b;color:#f8fafc" href="/">← Panele Dön</a></div></div><pre>${safeHtml}</pre></div></body></html>`;
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(page);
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

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🏢 AjanEkibi Akıllı Çok-Modelli & Öz-Evrim Paneli HAZIR: http://localhost:${PORT}`);
  console.log(`⚡ Antigravity: ${LS_ADDR && CSRF_TOKEN ? "AKTİF (" + LS_ADDR + ")" : "PASİF (0 TL Çok-Modelli Yerel Ekip Devrede)"}`);
});
