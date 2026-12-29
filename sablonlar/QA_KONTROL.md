# 🛡️ Nehir (09-hukuk-qa) — Çift Kontrol (Maker–Checker) Denetim Listesi

Her departman bir işi bitirdiğinde teslim etmeden önce şu 6 madde tek tek onaylanır. **Geçme eşiği: `9.0 / 10`** (9 altı her madde teslim öncesi düzeltilir):

- [ ] **1. Kaynaksız Rakam & Doğrulama:** Uydurma istatistik, onaysız fiyat, sahte yorum/referans veya doğrulanmamış iletişim bilgisi yok; sabit hatlara (`0264`) sahte `wa.me/` eklenmemiş; rehberde geçen alan adları şerh edilmiş / kontrol edilmiş.
- [ ] **2. Tutarlılık:** Fiyat, hizmet kapsamı, telefon, e-posta, adres, Instagram, kaynak listesi ve MD↔HTML `mailto:` taslakları tüm dosyalarda birebir aynı.
- [ ] **3. Kural Kitabı Uyumu:** `KURAL_KITABI.md` güncel kuralları uygulanmış; HTML'de literal Markdown (`*...*`, `**...**`) kalmamış; konsept görsel uyarısı mevcut.
- [ ] **4. Görsel, Mobil & Kod Kalitesi:** Kırık görsel/link yok, UTF-8 temiz (CSV'de UTF-8 BOM var), `input/select/textarea >= 16px`, gridlerde `minmax(0, 1fr)`, uzun e-posta/linklerde `overflow-wrap: anywhere`, mobil menü `top: 100%` ve link tıklanınca otomatik kapanıyor.
- [ ] **5. Güvenlik Frenleri:** `GUVENLIK_FRENLERI.md` kapsamındaki 7 frenden biri ihlal edilmemiş; dış gönderim onayı fiilen `KARAR_MASASI.md`'ye eklenmiş.
- [ ] **6. Hafıza Güncellemesi:** `DURUM.md`, `IS_LISTESI.md`, `ORTAK_MASA.md` ve `KARAR_MASASI.md` eşzamanlı güncellenmiş.
- [ ] **7. Gerçek İnsan Gibi Uçtan Uca Canlı Test (`ajan-insan-testi.js`):** Proje gerçek tarayıcıda (masaüstü + mobil 390px) insan gibi kullanılıp/oynanıp test edilmiş; sıfır JS/konsol hatası, kırık görsel/boş ekran yok, oyunlarda `▶ OYNA` → aktif oynanış/tuşlar → duraklatma/garaj → başarılı & başarısız (`OYUN BİTTİ`) durumlar → `🔄 TEKRAR OYNA` tam döngüsü doğrulanmış; tespit edilen her engel teslim öncesi otomatik düzeltilmiş.
