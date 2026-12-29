# 🧠 %100 Bağımsız Çok-Modelli Yerel AI Yönlendirme Matrisi (0 TL)

AjanEkibi hiçbir ücretli bulut aboneliğine bağlı değildir. Bilgisayarınızda çalışan **3 ücretsiz yerel uzman AI modeli** her görevi otomatik paylaşır ve **3 aşamalı kalite döngüsüyle** sürekli kendini geliştirir.

---

## 1. Hangi Yapay Zeka Hangi İşi Otomatik Alır?

| Uzmanlık Alanı | Departmanlar / Anahtar Kelimeler | Uzman Üretici (Maker) | Bağımsız Denetçi (Nehir QA) |
|---|---|---|---|
| **💻 Kod, Website, Oyun, Tasarım** | `04-teknoloji-web`, `03-tasarim-gorsel`, website, oyun, html, kod, logo | `qwen2.5-coder:7b` | `deepseek-r1:8b` |
| **🛡️ QA Denetim, Finans, Analiz, Lead** | `09-hukuk-qa`, `07-finans-gelir`, `01-yonetim`, `02-arastirma-lead`, `10-proje-b2b` | `deepseek-r1:8b` | `gemma3:4b` |
| **✍️ Türkçe Metin, Senaryo, Pazarlama, Mail** | `05-film-video`, `06-pazarlama-sosyal`, `08-musteri-eposta` | `gemma3:4b` | `deepseek-r1:8b` |

---

## 2. 3 Aşamalı Süper Kalite & Öz-Evrim Döngüsü
1. **Aşama 1 — Uzman Üretici (Maker):** Şirket kural kitabını (`KURAL_KITABI.md`), tüm damıtılmış yetenekleri (`yetenekler/*.md`) ve bugüne kadar öğrenilen dersleri (`yetenekler/ogrenilen-dersler.md`) okuyarak üretir.
2. **Aşama 2 — Bağımsız Baş Denetçi Nehir (Checker):** Üreticiden **farklı** bir uzman model çıktıyı `sablonlar/QA_KONTROL.md` kriterlerine göre 1–10 arası puanlar ve eksikleri listeler.
3. **Aşama 3 — Otomatik İyileştirme (Refiner) + Evrim Kaydı:** Puan 9/10 altındaysa üretici AI eksikleri kapatıp 2. sürümü üretir ve çıkarılan altın ders kalıcı olarak `yetenekler/ogrenilen-dersler.md` dosyasına yazılır.
