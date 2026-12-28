#!/usr/bin/env node
// AjanEkibi — 45 satırlık ultra sade yerel dosya sunucusu (sıfır bağımlılık)
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3456;
const ROOT = __dirname;

function readSafe(p) {
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
}

const server = http.createServer((req, res) => {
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
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({
      deptNotes,
      ortakMasa: readSafe(path.join(ROOT, "ORTAK_MASA.md")),
      kararMasasi: readSafe(path.join(ROOT, "KARAR_MASASI.md"))
    }));
  }

  if (req.url === "/api/order" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { dept, command } = JSON.parse(body);
        const today = new Date().toISOString().slice(0, 10);
        const row = `| ${today} | \`CEO Panel\` | \`${dept}\` | 🔴 Yüksek | ${command} |\n`;
        const ortakPath = path.join(ROOT, "ORTAK_MASA.md");
        let md = readSafe(ortakPath);
        const marker = "## ✅ Tamamlanan Paslar";
        md = md.includes(marker) ? md.replace(marker, row + "\n" + marker) : md + "\n" + row;
        fs.writeFileSync(ortakPath, md, "utf8");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false }));
      }
    });
    return;
  }

  const filePath = path.join(ROOT, "panel.html");
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`🏢 AjanEkibi Basit CEO Paneli hazır: http://localhost:${PORT}`);
});
