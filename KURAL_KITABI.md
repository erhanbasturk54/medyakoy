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
   - Kusursuz mobil + masaüstü düzen (mobilde taşma yok, `input/select/textarea` en az `16px`, `minmax(0, 1fr)`, uzun e-posta/linklerde `overflow-wrap: anywhere`, mobil menü link tıklanınca otomatik kapanmalı),
   - Temsilî/yapay zeka görseller kullanıldığında açık *"temsilî konsept görsel"* bilgilendirmesi,
   - Net aksiyon çağrısı (yalnızca doğrulanmış cep hattında WhatsApp `wa.me/`, sabit hat `0264` ise yalnızca `tel:` + `mailto:` + Harita).
5. **Önce Değer Göster, Sonra Teklif Sun:** Yerel işletmelere soğuk satış yaparken kuru metin yerine o işletmeye özel canlı demo site veya somut iyileştirme örneğiyle gidilir.
6. **Üretici ≠ Denetçi:** Üreten ajan işi bitirdikten sonra mutlaka `09-hukuk-qa` (`Nehir`) gözüyle kontrol yapılır; sorun varsa teslim edilmeden önce düzeltilir.

## 3. Teknik & Maliyet Kuralları
7. **Sıfır Gereksiz Maliyet:** Ücretsiz ve güvenilir altyapılar (GitHub Pages, OpenStreetMap, FFmpeg, Google Apps Script, yerel Antigravity araçları) her zaman ücretli aboneliklere tercih edilir.
8. **Sıfır Kırık Kod:** Teslim edilen her HTML/CSS/JS/Python kodu çalıştırılıp veya sentaks kontrolünden geçirilip doğrulanır.
9. **Gerçek İnsan Gibi Uçtan Uca Canlı Test & Otomatik Düzeltme (Zorunlu):** Bir işi yapan ajan, işi bitirdiğinde ürünü gerçek bir insan gibi uçtan uca test etmeden teslim edemez ve yayına alamaz:
   - **Oyun projelerinde:** Gerçek tarayıcıda (`ajan-insan-testi.js` / Headless Chrome) oyunu açar, `▶ OYNA` tuşuna basar, gerçek oyuncu gibi klavye/fare/dokunmatik kontrollerle oynar, görsel/WebGL kare akışını, puan/kombo artışını, duraklatma/garaj/ses butonlarını, **başarılı ve başarısız (Oyun Bitti) durumlarını** ve `🔄 TEKRAR OYNA` sıfırlamasını masaüstü + mobilde tek tek test eder. Oynanışa engel tek bir hata bile çıkarsa otomatik düzeltip yeniden test eder.
   - **Web sitesi ve uygulama projelerinde:** Gerçek tarayıcıda masaüstü (1440px) ve mobil (390px) ekranlarda açar, tüm görsellerin yüklendiğini, konsol/JS hatası olmadığını, yatay taşma olmadığını, tüm menü/buton/form etkileşimlerinin çalıştığını gerçek kullanıcı gibi tıklayıp doğrular; sorun varsa otomatik düzeltmeden teslim etmez.
   - **Diğer tüm projelerde (video, teklif, araştırma, otomasyon):** Üretilen çıktı son kullanıcı gözüyle baştan sona oynatılır/okunur, bozuk dosya, kırık link, eksik veri veya başarısız senaryo varsa teslim öncesi otomatik düzeltilir.

---

## 🧬 Öğrenilen Yeni Kurallar (Sürekli Evrim Kaydı)
- `[2026-12-28]` Mobil tarayıcılarda otomatik yakınlaştırmayı (auto-zoom) önlemek için tüm form/input elemanları mobilde `16px` ve üzerinde tutulur.
- `[2026-12-28]` Mobil üst başlıklar ve buton grupları yatay sıkıştırılmaz; dar ekranlarda dikey (`flex-direction: column`) veya 2 sütunlu temiz ızgara kullanılır.
- `[2026-12-28]` HTML içine literal Markdown (`*...*`, `**...**`) kesinlikle bırakılmaz; `<em>` / `<strong>` kullanılır.
- `[2026-12-28]` Sabit hat (`0264` vb.) numaralar için sahte `wa.me/` WhatsApp linki üretilmez; `tel:` + `mailto:` kullanılır.
- `[2026-12-28]` Teslimat öncesi `KARAR_MASASI.md`, `ORTAK_MASA.md`, `DURUM.md` ve `IS_LISTESI.md` eşzamanlı güncellenir; *"eklendi"* denilen her kayıt fiilen dosyada bulunmalıdır.
- `[2026-12-28]` Tarayıcı simülasyonu yerine gerçek Antigravity dosya + alt-ajan + `image-generator` altyapısı kullanılır; tüm hafıza Markdown dosyalarında yaşar.
- `[2026-12-28]` Çok bölümlü fotoğraf arka planlarda `background-attachment: fixed` kullanılmaz (`overflow: hidden` + `position: absolute; object-fit: cover` + koyu/açık fallback + WCAG AA `>= 4.5:1` scrim); dış kaynaklardan indirilen her görsel HTML'e bağlanmadan önce görsel olarak doğrulanır.
- `[2026-12-28]` **Sinematik Fotoğraf & Herkese Açık Müşteri Linki Standardı:** Müşterilere maille gönderilecek her demo web sitesi mutlaka özel sinema/mimari fotoğraf kamerası kalitesinde (`image-generator`, doğal altın saat ışığı, gerçek doku ve derinlik — ucuz stok/ikon yasak) görsellerle üretilir ve teklif maillerinde mutlaka **herkese açık canlı HTTPS önizleme linki** (`https://ajanekibi-kopru.ajanekibi-erhan.workers.dev/preview/<departman>/<dosya>.html`) kullanılır (bilgisayar kapalı olsa bile müşteri resimli eksiksiz siteyi görür).
- `[2026-12-29]` **Mobil Kart Düzeni Kuralı:** Liste kartlarında metin bloğu ile çoklu buton grubu yan yana `flex:1; min-width:0` ile sıkıştırılmaz (mobilde harf harf dikey kırılma yapar); bilgi bloğu her zaman tam genişlikte üstte, aksiyon butonları (`Demo`, `Teklif`, `Sil`) ayrı satırda altta yer alır.
- `[2026-12-28]` **Özgün Vektörel Logo Standardı:** İşletme logoları (özellikle `image-generator` HTTP 429 kotasında veya yüksek DPI keskinliği için) metinsiz, geometrik olarak polar-doğrulanmış `128×128` `.svg` (`role="img"`, Türkçe `aria-label`, `1.4–3 KB`) olarak üretilip favicon, navbar, footer, vitrin kart ve modal alanlarına `flex-shrink: 0` + eşit `border-radius` + *"temsilî konsept logo"* bilgilendirmesiyle bağlanır; `<= 480px` dar ekranlarda `.brand` `min-width: 0; flex-shrink: 1` ile taşma engellenir.
- `[2026-12-28]` **Vektör İkonlu Navigasyon & Erişilebilirlik Standardı:** Sekme, menü, CTA, modal ve yüzen tuşlarda işletim sistemine göre değişen emojiler yerine tek çizgi kalınlıklı satır içi `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">` (`currentColor`) ikonlar kullanılır; sticky header bulunan sayfalarda `scroll-margin-top`/`scroll-padding-top`, DOM sırasıyla uyumlu `rAF` scroll-spy, `:focus-visible`, `prefers-reduced-motion`, filtre tuşlarında `role="group"` + `aria-pressed` ve beyaz yazılı butonlarda `>= 4.5:1` WCAG AA kontrast (`#15803D`, `#8C6A39`, `#9E4B2D` vb.) zorunludur.
- `[2026-12-28]` **Form Kutucuğu Taşma Koruması & iOS Safari Standardı:** Tüm `input/select/textarea` öğelerinde `display: block; width: 100%; max-width: 100%; min-width: 0; min-height: 46px; font-size: 16px; -webkit-appearance: none; appearance: none;` zorunludur; `<select>` öğelerinde kenara yapışan yerel ok yerine özel SVG chevron + `padding-right: 36px–38px` + `ellipsis`, `input[type="date"]` için `::-webkit-date-and-time-value { text-align: left }`, çok sütunlu form gridlerinde `repeat(auto-fit, minmax(min(100%, 215px), 1fr))` + `gap: 0 14px` (çift dikey boşluğu önler), araç çubuğu filtrelerinde iç içe flex yerine CSS Grid ve `<= 480px` uzun `.btn` etiketlerinde `white-space: normal` uygulanır; yüzen CTA bulunan sayfalarda mobil `footer` altına `padding-bottom: 88px` bırakılır.
- `[2026-12-28]` **Bireysel (Şirketsiz) Teklif Mail Standardı & Koşul Şeridi Uyumu:** Kurucu bireysel ve şirket olmadan çalıştığı için tüm teklif maili ve WhatsApp taslaklarında ajans/çoğul dil (`biz`, `hazırladık`, `alabiliriz`, `Saygılarımızla`, `Sakarya Dijital Tasarım`) yerine tekil `"ben"` dili (`hazırladım`, `tasarladım`, `alabilirim`, `Saygılarımla`, `Erhan Baştürk`) kullanılır; `"Şirketim yok, bireysel olarak kendim yapıyorum; KDV yok"` ve **alan adının (domain) kişisel bilgilerle site sahibi tarafından satın alınması** açıkça belirtilir, vergi/kaçınma çağrışımlı ifadeler (`faturasız`, `elden`) yasaktır ve B2B ödeme belgeleme (SMMM, gider pusulası, stopaj, brüt/net, GVK md. 82 arızi kazanç sınırı) `KARAR_MASASI.md` içinde kurucu hatırlatması olarak tutulur. Güncel Sakarya teklif tabanı: **`50.000 TL net` (KDV yok) + `6 ay boyunca ücretsiz destek`**. Çok sütunlu koşul şeritleri (`.terms-strip`) `<= 959px` altında tek sütuna düşürülür.
- `[2026-12-29]` **Gerçek İnsan Gibi Canlı Test & Otomatik Hata Düzeltme Kuralı:** Üretilen her proje (oyun, web sitesi, uygulama, video, otomasyon) teslim edilmeden önce gerçek tarayıcıda insan gibi uçtan uca test edilir (`ajan-insan-testi.js`). Oyunlarda gerçek oyuncu gibi başlangıçtan bitişe kadar oynama, tüm tuş/dokunmatik aksiyonlar, başarılı ve başarısız (`OYUN BİTTİ` → `TEKRAR OYNA`) durumlar, WebGL/Canvas canlı kare kontrolü ve sıfır konsol hatası zorunludur; hata yakalanırsa ajan sorunu kendisi düzeltip tekrar test etmeden teslim edemez.
