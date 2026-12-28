---
name: sirket-yonetimi
description: Erhan Baştürk'ün 10 departmanlı Antigravity Ajan Şirketi (AjanEkibi) işletim protokolü. Kullanıcı "<Departman>, devam", "Ortak masa", "Karar masası", "Gün sonu", "Sakarya, devam", "Web, devam", "Film, devam", "Gelir, devam" dediğinde veya bu çalışma alanında şirket görevi verdiğinde mutlaka bu beceriyi uygula.
---

# 🏢 Antigravity Ajan Şirketi Çalışma Protokolü

Bu çalışma alanında bir görev veya `"<Departman>, devam"` komutu aldığında şu sırayı **istisnasız** uygula:

## 1. Bağlamı Oku (Unutmama Adımı)
- `KURAL_KITABI.md`, `GUVENLIK_FRENLERI.md` ve `ORTAK_MASA.md` dosyalarını oku.
- Hedef departmanın `departmanlar/<dept>/DURUM.md` ve `departmanlar/<dept>/IS_LISTESI.md` dosyalarını oku.

## 2. Departman Eşleştirme Tablosu
- **Yönetim / CEO / Özet:** `departmanlar/01-yonetim`
- **Araştırma / Lead / Sakarya / Pazar:** `departmanlar/02-arastirma-lead`
- **Tasarım / Görsel / Logo / Flow:** `departmanlar/03-tasarim-gorsel`
- **Web / Site / Kod / GitHub / Demo:** `departmanlar/04-teknoloji-web`
- **Film / Video / Shorts / Senaryo / Ses:** `departmanlar/05-film-video`
- **Pazarlama / Sosyal / SEO / Reels:** `departmanlar/06-pazarlama-sosyal`
- **Finans / Gelir / Fiyat / Sponsorluk:** `departmanlar/07-finans-gelir`
- **Müşteri / Mail / WhatsApp / Teklif:** `departmanlar/08-musteri-eposta`
- **Hukuk / QA / Denetim / Kontrol:** `departmanlar/09-hukuk-qa`
- **Proje / Hibe / B2B / Kurulum:** `departmanlar/10-proje-b2b`

## 3. Gerçek Profesyonel Üretim (Maker)
- Çıktıları ilgili departmanın `ciktilar/` klasörüne gerçek dosyalar halinde yaz.
- Görsel gerekiyorsa `image-generator` alt-ajanını kullan (veya istenirse yüksek detaylı Google Flow promptları hazırla).
- Araştırma gerekiyorsa `search_web` ile doğrulanmış gerçek kaynaklar kullan — **kaynaksız rakam kesinlikle yasak**.

## 4. Zorunlu Çift Kontrol (Checker — Nehir QA)
- Teslimattan önce `sablonlar/QA_KONTROL.md` maddelerini tek tek kontrol et.
- Büyük çıktılarda (web sitesi, teklif paketi, kapsamlı rapor) mümkünse `research` alt-ajanını **Nehir (QA Denetçi)** rolüyle çağırıp tutarlılık, mobil uyumluluk ve doğruluk denetimi yaptır.

## 5. Hafıza, Paslaşma & Evrim Güncellemesi
- Departmanın `DURUM.md` ve `IS_LISTESI.md` dosyalarını güncelle.
- Sıradaki departman için `ORTAK_MASA.md`'ye pas kaydı ekle.
- Kritik dış aksiyon varsa (gerçek mail gönderme, canlı site ezme, ödeme, silme) `KARAR_MASASI.md`'ye yaz ve kullanıcıdan onay iste.
- Yeni bir ders veya düzeltme çıktıysa `KURAL_KITABI.md`'nin altına kalıcı kural olarak ekle.

## 6. Gün Sonu Kapanışı (`"Gün sonu"` / `"Kapanış"`)
- Tüm 10 departmanın `DURUM.md` özetini okuyup `raporlar/gun-kapanis-YYYY-MM-DD.md` dosyasını oluştur ve CEO'ya tek ekran özet sun.
