#!/usr/bin/env node
/**
 * AjanEkibi — Gerçek Antigravity Otomatik İş Başlatıcı Sunucu
 * Panelden (PC veya Telefon) verilen her görevi doğrudan Antigravity'ye
 * ConversationService/CreateConversation üzerinden otomatik başlatır (kopyala-yapıştır yok!).
 */
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const PORT = 3456;
const ROOT = __dirname;
const GH_RAW_ORTAK = "https://raw.githubusercontent.com/erhanbasturk54/medyakoy/main/ORTAK_MASA.md";
const PROCESSED_FILE = path.join(ROOT, ".processed_phone_orders.json");

const LS_ADDR = process.env.ANTIGRAVITY_LS_ADDRESS || "";
const CSRF_TOKEN = process.env.ANTIGRAVITY_CSRF_TOKEN || "";
const PROJECT_ID = process.env.ANTIGRAVITY_PROJECT_ID || "";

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

function callAntigravity(method, bodyObj) {
  return new Promise((resolve, reject) => {
    if (!LS_ADDR || !CSRF_TOKEN) {
      return reject(new Error("Antigravity oturum bilgisi yok (sunucuyu Antigravity içinden başlatın)."));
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

async function launchAntigravityTask(dept, command, sourceLabel = "CEO Panel") {
  const today = new Date().toISOString().slice(0, 10);
  const row = `| ${today} | \`${sourceLabel}\` | \`${dept}\` | 🔴 Yüksek | ${command} |\n`;
  const ortakPath = path.join(ROOT, "ORTAK_MASA.md");
  let md = readSafe(ortakPath);
  const marker = "## ✅ Tamamlanan Paslar";
  if (!md.includes(command)) {
    md = md.includes(marker) ? md.replace(marker, row + "\n" + marker) : md + "\n" + row;
    fs.writeFileSync(ortakPath, md, "utf8");
  }

  const fullPrompt =
    `${command}\n\n` +
    `[AjanEkibi Otomatik Çalıştırma] AGENTS.md, KURAL_KITABI.md, GUVENLIK_FRENLERI.md, ORTAK_MASA.md ve ` +
    `departmanlar/${dept}/DURUM.md dosyalarını okuyarak bu görevi doğrudan profesyonel şekilde üret. ` +
    `Bitince Nehir (QA) kontrolünden geçir, ilgili DURUM.md ve ORTAK_MASA.md dosyalarını güncelle.`;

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
  return conv;
}

// Telefondan GitHub ORTAK_MASA.md'ye gönderilen yeni emirleri her 20 sn kontrol edip otomatik başlatır
function pollPhoneOrdersFromGitHub() {
  if (!LS_ADDR || !CSRF_TOKEN) return;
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
            await launchAntigravityTask(dept, cmd, "Telefon CEO");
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

    let runs = [];
    if (LS_ADDR && CSRF_TOKEN) {
      try {
        const listRes = await callAntigravity("ListConversations", {
          pageSize: 12,
          tags: ["ajanekibi"],
          includeArchived: false
        });
        runs = (listRes.conversations || []).map((c) => ({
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
      deptNotes,
      ortakMasa: readSafe(path.join(ROOT, "ORTAK_MASA.md")),
      kararMasasi: readSafe(path.join(ROOT, "KARAR_MASASI.md")),
      runs
    }));
  }

  if (req.url === "/api/order" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { dept, command } = JSON.parse(body);
        const conv = await launchAntigravityTask(dept || "01-yonetim", command || "Yönetim, devam", "CEO Panel");
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, launched: true, conversationId: conv.id || null }));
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
  console.log(`🏢 AjanEkibi Otomatik Antigravity Paneli HAZIR: http://localhost:${PORT}`);
  console.log(`⚡ Antigravity Otomatik Çalıştırma: ${LS_ADDR && CSRF_TOKEN ? "AKTİF (" + LS_ADDR + ")" : "PASİF"}`);
});
