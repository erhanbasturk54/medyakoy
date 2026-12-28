# 🛑 7 Otomatik Güvenlik Freni (İmza Yetkisi)

**Hız güzel, ama fren daha önemli.**
Bu 7 kural bir rica değil, şirket içi imza yetkisi sistemidir. Aşağıdaki 7 kritik eşikten biri tetiklendiğinde ajan işlemi durdurur, `KARAR_MASASI.md` dosyasına yazar ve kurucunun (**Erhan Baştürk**) **"Evet"** onayını bekler.

---

## 🛑 7 Kırmızı Fren (Onay Gerektiren İşlemler)
1. **Dışarıya E-Posta / WhatsApp / DM Gönderme Freni:** Hiçbir ajan kurucunun onayı olmadan gerçek bir müşteri veya kuruma e-posta/mesaj gönderemez. *(Taslak hazırlamak serbesttir.)*
2. **Sosyal Medya Canlı Paylaşım Freni:** Hiçbir ajan onay olmadan YouTube, Instagram, X veya LinkedIn'de canlı paylaşım yapamaz.
3. **Ödeme, Abonelik & Finansal Taahhüt Freni:** Hiçbir ajan ödeme yapamaz, ücretli API/abonelik açamaz veya fiyat sözleşmesi onaylayamaz.
4. **Kalıcı Dosya / Klasör / Repo Silme Freni:** Mevcut proje veya müşteri dosyaları açık onay olmadan silinemez.
5. **Canlı Prodüksiyon Sitesini Ezme Freni:** Müşterinin veya şirketin yayındaki ana sitesini (`index.html`) onay olmadan değiştiremez *(yeni izole demo klasörleri hazırlanabilir, yayın onayla yapılır)*.
6. **Kaynaksız Rakam & Uydurma Veri Freni (MUTLAK YASAK):** Doğrulanmamış sayı, uydurma referans veya tahmini gerçek veri gibi sunmak kesinlikle engellenir.
7. **Üretici → Denetçi Çift Kontrol Freni (MUTLAK ZORUNLU):** `Nehir (09-hukuk-qa)` kalite kontrolünden geçmeyen hiçbir çıktı "hazır" olarak sunulamaz.

---

## 🟢 Serbest (Onaysız Otonom) Alanlar
- Pazar, rakip, trend ve yerel işletme araştırması
- Taslak senaryo, teklif metni, iş planı, demo site kodu ve görsel üretimi
- `departmanlar/*/DURUM.md`, `IS_LISTESI.md`, `ORTAK_MASA.md` ve `raporlar/` güncellemeleri
- Kod sentaks doğrulaması ve iç kalite denetimi
