# 🧪 Gerçek İnsan Gibi Uçtan Uca Canlı Test & Otomatik Düzeltme Protokolü

Bu yetenek tüm 14 departmandaki ajanlar için **zorunlu kalite kapısıdır**. Hiçbir proje yalnızca "kod yazıldı" veya "sentaks geçti" diyerek teslim edilmez.

## 1. Oyun Projeleri (2D / 3D HTML5)
1. Oyun gerçek Headless Chrome tarayıcısında masaüstü (`1280×800`) ve mobil (`390×844`) boyutlarında açılır.
2. Başlangıç ekranı (`▶ OYNA`), `🎨 GARAJ` ve `🔊 Ses` tuşları tıklanır.
3. Gerçek oyuncu gibi ok tuşları, WASD, Boşluk, fare sürükleme ve dokunmatik tuşlarla oyun aktif oynanır.
4. Canvas/WebGL karelerinin boş olmadığı ve hareket ettiği görsel farkla doğrulanır.
5. `⏸ Duraklat` / `▶ Devam Et` döngüsü test edilir.
6. Hem **başarılı durumlar** (skor/altın/kombo artışı) hem **başarısız durum** (`OYUN BİTTİ` ekranının açılması) ve ardından **`🔄 TEKRAR OYNA`** ile temiz sıfırlama test edilir.
7. Sıfır konsol hatası ve sıfır yakalanmamış istisna şarttır. Herhangi bir başarısızlıkta ajan hatayı otomatik düzeltip testi baştan çalıştırır.

## 2. Web Siteleri & Web Uygulamaları
1. Masaüstü (`1440×900`) ve iPhone (`390×844`) boyutlarında gerçek tarayıcıda açılır.
2. Tüm `<img>` görsellerinin eksiksiz yüklendiği (`naturalWidth > 0`) kontrol edilir.
3. Yatay taşma olmadığı (`scrollWidth <= innerWidth + 2`) ve form alanlarının en az `16px` olduğu doğrulanır.
4. Navigasyon, buton, modal ve formlar gerçek kullanıcı gibi tıklanır; sıfır JS hatası alınmadan teslim edilmez.
