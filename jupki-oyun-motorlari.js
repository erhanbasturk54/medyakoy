/**
 * AjanEkibi — Poki.com Kalitesinde Stüdyo HTML5 & 3D WebGL Oyun Motorları Yönlendiricisi
 * 7 farklı profesyonel oyun motoru:
 *  1. racing-3d       — Gerçek Three.js 3D Otoyol Drift & Makas (ışık, gölge, nitro FOV, garaj)
 *  2. action-3d       — Gerçek Three.js 3D 3-Şeritli Parkur & Koşu (zıpla, kay, tren, rampa, jetpack)
 *  3. shooter-pro     — HD Galaksi/Arena Nişancı + Çok Taretli BOSS Savaşları
 *  4. sports-pro      — 3D Perspektif Gece Stadyumu Falso Penaltı Şampiyonası
 *  5. puzzle-pro      — HD Fasetli Kristal Eşleştirme (4'lü Yıldırım, 5'li Gökkuşağı Bombası)
 *  6. arcade-stack-3d — Gerçek Three.js 3D İzometrik Gökdelen İnşa (3D kesme fiziği + şok dalgası)
 *  7. arcade-skyhop   — HD Bulut & Uzay Zıplama Parkuru (yay, jetpack, dron ezme, biyom geçişi)
 */
const { buildRacing3D } = require("./oyun-motorlari/racing-3d");
const { buildActionRunner3D } = require("./oyun-motorlari/action-3d");
const { buildShooterPro } = require("./oyun-motorlari/shooter-pro");
const { buildSportsPro } = require("./oyun-motorlari/sports-pro");
const { buildPuzzlePro } = require("./oyun-motorlari/puzzle-pro");
const { buildStack3D } = require("./oyun-motorlari/arcade-stack-3d");
const { buildSkyHopPro } = require("./oyun-motorlari/arcade-skyhop");

function detectTheme(concept, title) {
  const txt = `${concept || ""} ${title || ""}`.toLowerCase();
  if (/kanyon|çöl|kaya|tapınak|canyon/.test(txt)) return "canyon";
  if (/gün batımı|sahil|palmiye|sunset|yaz/.test(txt)) return "sunset";
  return "neon-city";
}

function buildVerifiedTurkishGameHtml(meta) {
  const cat = String(meta.category || "arcade").toLowerCase();
  const txt = `${meta.title || ""} ${meta.concept || ""} ${meta.descriptionTr || ""}`.toLowerCase();
  const enriched = { ...meta, theme: meta.theme || detectTheme(meta.concept, meta.title) };

  if (cat === "racing" || /drift|yarış|otoban|araba|tünel|turbo/.test(txt)) {
    return buildRacing3D(enriched);
  }
  if (cat === "shooter" || /galaksi|uzay|meteor|zombi|lazer|nişancı|boss/.test(txt)) {
    return buildShooterPro(enriched);
  }
  if (cat === "sports" || /penaltı|futbol|gol|şut|stadyum|basket/.test(txt)) {
    return buildSportsPro(enriched);
  }
  if (cat === "puzzle" || /kristal|renk|eşleştir|bulmaca|zeka|hafıza|labirent/.test(txt)) {
    return buildPuzzlePro(enriched);
  }
  if (cat === "action" || /koşu|parkur|ninja|çatı|kanyon|tren|kaçış/.test(txt)) {
    return buildActionRunner3D(enriched);
  }
  if (/gökdelen|stack|blok|inşa|denge|kat/.test(txt)) {
    return buildStack3D(enriched);
  }
  return buildSkyHopPro(enriched);
}

module.exports = {
  buildVerifiedTurkishGameHtml,
  engines: {
    buildRacing3D,
    buildActionRunner3D,
    buildShooterPro,
    buildSportsPro,
    buildPuzzlePro,
    buildStack3D,
    buildSkyHopPro
  }
};
