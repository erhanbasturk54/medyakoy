# 🧠 Akıllı Çok-Modelli AI Yönlendirme & Öz-Evrim Matrisi

AjanEkibi tek bir yapay zeka modeline bağlı kalmaz; **her iş türünde en güçlü uzman AI** otomatik seçilir ve her çıktı **3 aşamalı kalite döngüsünden** geçerek tekil bir modelden (tek geçişli Claude veya ham Antigravity) daha yüksek kalite üretir.

---

## 1. Hangi Yapay Zeka Hangi İşi Otomatik Alır?

| Uzmanlık Alanı | Departmanlar / Anahtar Kelimeler | 1. Öncelik (Canlı Araç Gerektiren) | 0 TL Yerel Uzman AI (Ollama) | Denetçi (Nehir QA) |
|---|---|---|---|---|
| **💻 Kod, Website, Oyun, Otomasyon** | `04-teknoloji-web`, website, oyun, html, kod, uygulama | Antigravity (`pro`) + Yetenek Damıtma | `qwen2.5-coder:7b` (veya `14b`) | `deepseek-r1:8b` |
| **🛡️ QA Denetim, Finans, Mantık, Strateji** | `09-hukuk-qa`, `07-finans-gelir`, `01-yonetim`, `10-proje-b2b` | Antigravity (`pro`) | `deepseek-r1:8b` | `gemma3:4b` / `qwen2.5-coder:7b` |
| **✍️ Türkçe Metin, Senaryo, Pazarlama, Mail** | `05-film-video`, `06-pazarlama-sosyal`, `08-musteri-eposta` | Antigravity (`pro`) | `gemma3:4b` (veya `gemma3:12b` / `qwen2.5:7b`) | `deepseek-r1:8b` |
| **🎨 Görsel, Logo, Marka & Gerçek Web Lead** | `03-tasarim-gorsel`, `02-arastirma-lead` | Antigravity (`image-generator` + `search_web`) | `gemma3:4b` (SVG/Tasarım & Analiz) | `deepseek-r1:8b` |

> **Otomatik Yedekleme:** Tercih edilen yerel uzman henüz indirilmemişse sistem hata vermez; kurulu en yakın uzman modele otomatik geçer.

---

## 2. Tekil Bir Modelden Daha İyi Olmanın 3 Aşamalı Motoru

Tekil bir AI (tek seferlik Claude/ChatGPT/Antigravity) tek geçişte yanıt verir ve hatasını görmez. AjanEkibi'nde her görev **3 zorunlu aşamadan** geçer:

1. **Aşama 1 — Uzman Üretici (Maker):** Şirket anayasası (`KURAL_KITABI.md`), tüm damıtılmış yetenekler (`yetenekler/*.md`) ve bugüne kadar öğrenilmiş tüm dersler (`yetenekler/ogrenilen-dersler.md`) bağlama yüklenerek ilk profesyonel üretim yapılır.
2. **Aşama 2 — Bağımsız Baş Denetçi Nehir (Checker):** Mümkünse üreticiden **farklı** bir akıl yürütme modeli (`deepseek-r1:8b`) çıktıyı `sablonlar/QA_KONTROL.md` kriterlerine göre 1–10 arası puanlar ve somut eksikleri raporlar.
3. **Aşama 3 — Otomatik Revizyon (Refiner) + Kalıcı Evrim:**
   - Puan **9/10 altındaysa** üretici AI, Nehir'in eleştirilerini alıp çıktıyı **otomatik olarak yeniden iyileştirir** (kullanıcıya ham taslak değil, denetlenmiş 2. sürüm teslim edilir).
   - Görev bitince çıkan altın kural otomatik olarak `yetenekler/ogrenilen-dersler.md` dosyasına kaydedilir — bir sonraki görevde tüm 12 ajan bu dersi bilerek başlar.

---

## 3. Usta–Çırak Damıtma (Antigravity → 0 TL Yerel Ajanlar)
- Antigravity açıkken yapılan her profesyonel işten (website kalıbı, oyun fiziği, satış maili yapısı, video kancası) tekrar kullanılabilir kurallar `yetenekler/` klasörüne kaydedilir.
- Böylece yerel ücretsiz modeller her geçen gün Antigravity'nin tecrübesini devralır ve abonelik maliyeti olmadan aynı şirket kalitesini üretir.
