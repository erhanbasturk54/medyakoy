#!/usr/bin/env node
/**
 * AjanEkibi — Çift Motorlu Otonom Ajan Sunucusu
 * Motor 1: Antigravity (ConversationService — otomatik iş başlatır ve yetenekleri yetenekler/'e damıtır)
 * Motor 2: %100 Ücretsiz Yerel Ollama Ajan Motoru (Antigravity olmadan, 0 TL, tüm KURAL_KITABI + yetenekler/'i okuyup dosya üretir)
 */
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const PORT = 3456;
const ROOT = __dirname;
const SKILLS_DIR = path.join(ROOT, "yetenekler");
const GH_RAW_ORTAK = "https://raw.githubusercontent.com/erhanbasturk54/medyakoy/main/ORTAK_MASA.md";
const PROCESSED_FILE = path.join(ROOT, ".processed_phone_orders.json");

const LS_ADDR = process.env.ANTIGRAVITY_LS_ADDRESS || "";
const CSRF_TOKEN = process.env.ANTIGRAVITY_CSRF_TOKEN || "";
const PROJECT_ID = process.env.ANTIGRAVITY_PROJECT_ID || "";

fs.mkdirSync(SKILLS_DIR, { recursive: true });

function readSafe(p) {
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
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
          previewUrl: isDirectWeb
            ? `/dosya/${encodeURI(rel)}`
            : `/onizle?yol=${encodeURIComponent(rel)}`,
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
          resolve({ available: models.length > 0, models });
        } catch {
          resolve({ available: false, models: [] });
        }
      });
    });
    req.on("error", () => resolve({ available: false, models: [] }));
    req.on("timeout", () => { req.destroy(); resolve({ available: false, models: [] }); });
  });
}

function callOllamaChat(model, systemPrompt, userPrompt) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      model,
      stream: false,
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
        timeout: 180000
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(data);
            const text = parsed?.message?.content;
            if (!text) return reject(new Error("Boş Ollama yanıtı"));
            resolve(text.trim());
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

async function runWithLocalOllama(dept, command) {
  const ollama = await checkOllama();
  if (!ollama.available) {
    throw new Error("Yerel Ollama çalışmıyor. Ücretsiz kurulum: winget install Ollama.Ollama && ollama pull qwen2.5-coder:7b");
  }
  const preferred =
    ollama.models.find((m) => /qwen2\.5-coder|qwen2\.5|llama3|gemma/i.test(m)) || ollama.models[0];

  const runObj = {
    id: "ollama_" + Date.now(),
    title: `🦙 [${preferred}] ${command.slice(0, 56)}`,
    runState: "RUN_STATE_RUNNING",
    updateTime: new Date().toISOString()
  };
  localOllamaRuns.unshift(runObj);
  if (localOllamaRuns.length > 12) localOllamaRuns.pop();

  const kural = readSafe(path.join(ROOT, "KURAL_KITABI.md"));
  const durum = readSafe(path.join(ROOT, "departmanlar", dept, "DURUM.md"));
  const skillsText = listDistilledSkills()
    .map((s) => `--- YETENEK: ${s.name} ---\n${s.content}`)
    .join("\n\n")
    .slice(0, 4500);

  const systemPrompt =
    `Sen AjanEkibi'nin %100 ücretsiz yerel AI ajanısın (${dept} departmanı). ` +
    `Aşağıdaki şirket kural kitabını ve Antigravity'den damıtılmış yetenekleri birebir uygula. ` +
    `Kaynaksız uydurma rakam yazma, profesyonel ve eksiksiz Türkçe çıktı üret.\n\n` +
    `KURAL KİTABI:\n${kural.slice(0, 2200)}\n\nDAMITILMIŞ YETENEKLER:\n${skillsText}`;

  const userPrompt = `Departman DURUM.md:\n${durum}\n\nCEO EMRİ:\n${command}\n\nLütfen görevi eksiksiz üret ve en sona "Öğrenilen Kural:" başlığıyla 1 cümlelik evrim notu ekle.`;

  // Arka planda çalıştır ki panel anında yanıt alsın
  callOllamaChat(preferred, systemPrompt, userPrompt)
    .then((output) => {
      const outDir = path.join(ROOT, "departmanlar", dept, "ciktilar");
      fs.mkdirSync(outDir, { recursive: true });
      const ts = Date.now();
      let fileName = `yerel-ajan-${ts}.md`;
      // Eğer çıktı tam bir HTML web sitesi içeriyorsa doğrudan canlı önizlenebilir .html olarak kaydet
      const htmlMatch = output.match(/```html\s*([\s\S]*?)```/i) || (output.includes("<!DOCTYPE html") ? [null, output.slice(output.indexOf("<!DOCTYPE html"))] : null);
      if (htmlMatch && htmlMatch[1] && htmlMatch[1].includes("<html")) {
        fileName = `website-${ts}.html`;
        fs.writeFileSync(path.join(outDir, fileName), htmlMatch[1].trim(), "utf8");
      } else {
        fs.writeFileSync(path.join(outDir, fileName), `# 🦙 Yerel Ücretsiz Ajan Çıktısı (${preferred})\n\n**Emir:** ${command}\n\n${output}\n`, "utf8");
      }

      // DURUM.md güncelle
      const durumPath = path.join(ROOT, "departmanlar", dept, "DURUM.md");
      const today = new Date().toISOString().slice(0, 10);
      fs.appendFileSync(durumPath, `\n- [${today}] 🦙 Yerel ajan (${preferred}) tamamladı: \`ciktilar/${fileName}\`\n`, "utf8");

      runObj.runState = "RUN_STATE_IDLE";
      runObj.title = `🦙 [${preferred}] ${command.slice(0, 42)} → ${fileName}`;
      console.log(`[OLLAMA TAMAMLANDI] ${dept}/${fileName}`);
    })
    .catch((err) => {
      runObj.runState = "RUN_STATE_IDLE";
      runObj.title = `❌ [Ollama Hata] ${err.message.slice(0, 50)}`;
      console.error("[OLLAMA HATA]", err.message);
    });

  return { engine: "ollama", model: preferred, id: runObj.id };
}

async function launchTask(dept, command, sourceLabel = "CEO Panel", engine = "auto") {
  recordOrderToOrtakMasa(dept, command, sourceLabel);

  const canAg = Boolean(LS_ADDR && CSRF_TOKEN);
  if (engine === "ollama" || (engine === "auto" && !canAg)) {
    return await runWithLocalOllama(dept, command);
  }

  const fullPrompt =
    `${command}\n\n` +
    `[AjanEkibi Otomatik Çalıştırma] AGENTS.md, KURAL_KITABI.md, GUVENLIK_FRENLERI.md, ORTAK_MASA.md, yetenekler/ ve ` +
    `departmanlar/${dept}/DURUM.md dosyalarını okuyarak bu görevi doğrudan profesyonel şekilde üret. ` +
    `Bitince Nehir (QA) kontrolünden geçir, ilgili DURUM.md ve ORTAK_MASA.md dosyalarını güncelle. ` +
    `Eğer tekrar kullanılabilir yeni bir yöntem/şablon ortaya çıktıysa yetenekler/ klasörüne ve KURAL_KITABI.md dosyasına kalıcı olarak kaydet.`;

  const body = {
    title: `🏢 ${command.slice(0, 64)}`,
    model: "pro",
    tags: ["ajanekibi", dept],
    prompt: [{ text: fullPrompt }]
  };
  if (PROJECT_ID) body.projectId = PROJECT_ID;

  const result = await callAntigravity("CreateConversation", body);
  const conv = result.conversation || {};
  console.log(`[ANTIGRAVITY BAŞLATILDI] ${command} -> id=${conv.id || "?"}`);
  return { engine: "antigravity", id: conv.id || null };
}

// Telefondan GitHub ORTAK_MASA.md'ye gönderilen yeni emirleri her 20 sn kontrol eder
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
            await launchTask(dept, cmd, "Telefon CEO", "auto");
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
    let agRuns = [];
    if (LS_ADDR && CSRF_TOKEN) {
      try {
        const listRes = await callAntigravity("ListConversations", {
          pageSize: 10,
          tags: ["ajanekibi"],
          includeArchived: false
        });
        agRuns = (listRes.conversations || []).map((c) => ({
          id: c.id,
          title: (c.annotations && c.annotations.title) || (c.state && c.state.summary) || "Ajan Görevi",
          runState: (c.state && c.state.runState) || "RUN_STATE_IDLE",
          updateTime: (c.state && c.state.updateTime) || ""
        }));
      } catch {}
    }

    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({
      antigravityConnected: Boolean(LS_ADDR && CSRF_TOKEN),
      ollama,
      skillsCount: listDistilledSkills().length,
      deptNotes,
      ortakMasa: readSafe(path.join(ROOT, "ORTAK_MASA.md")),
      kararMasasi: readSafe(path.join(ROOT, "KARAR_MASASI.md")),
      runs: [...localOllamaRuns, ...agRuns].slice(0, 12),
      outputs: listAllDepartmentOutputs()
    }));
  }

  // Canlı dosya sunumu (Üretilen .html website, .svg logo, görsel, video vb. yeni sekmede canlı açılır!)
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
        const { dept, command, engine } = JSON.parse(body);
        const info = await launchTask(dept || "01-yonetim", command || "Yönetim, devam", "CEO Panel", engine || "auto");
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
  console.log(`🏢 AjanEkibi Çift Motorlu Panel HAZIR: http://localhost:${PORT}`);
  console.log(`⚡ Antigravity: ${LS_ADDR && CSRF_TOKEN ? "AKTİF (" + LS_ADDR + ")" : "PASİF (Yerel Ollama yedekte)"}`);
});
