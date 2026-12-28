# 📖 Ortak Kural Kitabı (`KURAL_KITABI.md`)

**Hem Üretici hem Denetçi (Nehir QA) aynı kural kitabını okur.**
Yeni bir hata yakalandığında veya daha iyi bir yöntem bulunduğunda bu dosyanın en altına tarihle kalıcı kural olarak eklenir — böylece şirket her gün bir önceki günden daha akıllı çalışır.

---

## 1. Doğruluk & Tutarlılık Kuralları
1. **Kaynaksız Tek Rakam Yok (Uydurma Yasak):** Hiçbir raporda, teklifte, web sitesinde veya analizde uydurma istatistik, sahte müşteri sayısı, uydurma telefon/e-posta veya kaynaksız iddia yazılmaz.
2. **Departmanlar Arası Tutarlılık:** Anlatı, fiyat, bütçe, demo site içeriği, teklif maili ve sunum birbiriyle çelişemez. Fiyat veya kapsam değişirse ilgili tüm belgeler güncellenir.
3. **Şeffaflık:** Yapay zeka kullanımı gereken resmi başvuru/hibe dosyalarında şeffafça beyan edilir.

## 2. Üretim & Tasarım Kalite Kuralları
4. **Ajans Kalitesi Standardı:** Hiçbir web sitesi veya demo site "3 boş kutulu amatör şablon" olarak teslim edilmez. Her web sitesinde:
   - Gerçek, yüksek çözünürlüklü ve sektöre özgü görseller (`image-generator` veya Google Flow),
   - Temiz hiyerarşi, güçlü tipografi, yüksek kontrast,
   - Kusursuz mobil + masaüstü düzen (mobilde taşma yok, input'lar en az `16px` ki otomatik zoom yapmasın),
   - Net aksiyon çağrısı (WhatsApp / Arama / Harita / Form) bulunur.
5. **Önce Değer Göster, Sonra Teklif Sun:** Yerel işletmelere soğuk satış yaparken kuru metin yerine o işletmeye özel canlı demo site veya somut iyileştirme örneğiyle gidilir.
6. **Üretici ≠ Denetçi:** Üreten ajan işi bitirdikten sonra mutlaka `09-hukuk-qa` (`Nehir`) gözüyle kontrol yapılır; sorun varsa teslim edilmeden önce düzeltilir.

## 3. Teknik & Maliyet Kuralları
7. **Sıfır Gereksiz Maliyet:** Ücretsiz ve güvenilir altyapılar (GitHub Pages, OpenStreetMap, FFmpeg, Google Apps Script, yerel Antigravity araçları) her zaman ücretli aboneliklere tercih edilir.
8. **Sıfır Kırık Kod:** Teslim edilen her HTML/CSS/JS/Python kodu çalıştırılıp veya sentaks kontrolünden geçirilip doğrulanır.

---

## 🧬 Öğrenilen Yeni Kurallar (Sürekli Evrim Kaydı)
- `[2026-12-28]` Mobil tarayıcılarda otomatik yakınlaştırmayı (auto-zoom) önlemek için tüm form/input elemanları mobilde `16px` ve üzerinde tutulur.
- `[2026-12-28]` Mobil üst başlıklar ve buton grupları yatay sıkıştırılmaz; dar ekranlarda dikey (`flex-direction: column`) veya 2 sütunlu temiz ızgara kullanılır.
- `[2026-12-28]` Tarayıcı simülasyonu yerine gerçek Antigravity dosya + alt-ajan + `image-generator` altyapısı kullanılır; tüm hafıza Markdown dosyalarında yaşar.
