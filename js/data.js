window.MedyaKoy = window.MedyaKoy || {};

window.MedyaKoy.WORLD = {
  width: 1680,
  height: 1120,
  centerX: 840,
  centerY: 560,
  wallRx: 565,
  wallRy: 385
};

// Travian Köy Merkezi (Dorf2) tarzı dairesel yerleşimli 13 bina
window.MedyaKoy.BUILDINGS = [
  {
    id: "yayin_evi",
    name: "Merkez Binası (Yayın Evi)",
    subtitle: "Yönetim & Strateji",
    icon: "🏛️",
    ownerId: "defne",
    x: 735, y: 390, w: 210, h: 130,
    doorX: 840, doorY: 530,
    roofColor: "#b91c1c",
    wallColor: "#fef3c7",
    accentColor: "#f59e0b",
    isMainBuilding: true
  },
  {
    id: "meydan",
    name: "Askeri Üs (Köy Meydanı)",
    subtitle: "Toplantı & Emirler",
    icon: "🚩",
    ownerId: "defne",
    x: 745, y: 565, w: 190, h: 115,
    doorX: 840, doorY: 622,
    isPlaza: true,
    accentColor: "#f59e0b"
  },
  // Üst yay (Kuzey)
  {
    id: "kutuphane",
    name: "Akademi (Araştırma)",
    subtitle: "Trend & Veri",
    icon: "📚",
    ownerId: "kaan",
    x: 470, y: 240, w: 175, h: 112,
    doorX: 557, doorY: 360,
    roofColor: "#1d4ed8",
    wallColor: "#f8ebd4",
    accentColor: "#3b82f6"
  },
  {
    id: "senaryo_atolyesi",
    name: "Senaryo Köşkü",
    subtitle: "Hikaye & Kanca",
    icon: "✍️",
    ownerId: "selin",
    x: 750, y: 205, w: 180, h: 112,
    doorX: 840, doorY: 326,
    roofColor: "#7e22ce",
    wallColor: "#f8ebd4",
    accentColor: "#8b5cf6"
  },
  {
    id: "tasarim_kulubesi",
    name: "Tasarım Atölyesi",
    subtitle: "Thumbnail & Görsel",
    icon: "🎨",
    ownerId: "zeynep",
    x: 1030, y: 240, w: 175, h: 112,
    doorX: 1117, doorY: 360,
    roofColor: "#be185d",
    wallColor: "#f8ebd4",
    accentColor: "#ec4899"
  },
  // Batı yay
  {
    id: "kurgu_studyosu",
    name: "Kurgu Kışlası",
    subtitle: "Montaj & Ritim",
    icon: "🎬",
    ownerId: "mert",
    x: 335, y: 425, w: 175, h: 112,
    doorX: 518, doorY: 485,
    roofColor: "#c2410c",
    wallColor: "#f8ebd4",
    accentColor: "#ef4444"
  },
  {
    id: "ses_kabini",
    name: "Ses & Ozan Evi",
    subtitle: "Dublaj & SFX",
    icon: "🎙️",
    ownerId: "emre",
    x: 350, y: 615, w: 175, h: 112,
    doorX: 530, doorY: 670,
    roofColor: "#4338ca",
    wallColor: "#f8ebd4",
    accentColor: "#6366f1"
  },
  // Doğu yay
  {
    id: "otomasyon_atolyesi",
    name: "Demirci (AI Otomasyon)",
    subtitle: "Prompt & Pipeline",
    icon: "🤖",
    ownerId: "oguz",
    x: 1165, y: 425, w: 175, h: 112,
    doorX: 1158, doorY: 485,
    roofColor: "#0f766e",
    wallColor: "#f8ebd4",
    accentColor: "#14b8a6"
  },
  {
    id: "analitik_kulesi",
    name: "Gözetleme Kulesi (SEO)",
    subtitle: "Algoritma & CTR",
    icon: "📊",
    ownerId: "arda",
    x: 1150, y: 615, w: 175, h: 112,
    doorX: 1142, doorY: 670,
    roofColor: "#047857",
    wallColor: "#f8ebd4",
    accentColor: "#10b981"
  },
  // Güney yay
  {
    id: "denetim_evi",
    name: "Elçilik (QA & Arşiv)",
    subtitle: "Kalite & Fact-Check",
    icon: "🛡️",
    ownerId: "nehir",
    x: 475, y: 745, w: 170, h: 108,
    doorX: 560, doorY: 738,
    roofColor: "#475569",
    wallColor: "#f8ebd4",
    accentColor: "#64748b"
  },
  {
    id: "kahvehane",
    name: "Köy Hanı (Kahvehane)",
    subtitle: "Sohbet & Topluluk",
    icon: "☕",
    ownerId: "ceren",
    x: 665, y: 765, w: 170, h: 108,
    doorX: 750, doorY: 756,
    roofColor: "#9a3412",
    wallColor: "#f8ebd4",
    accentColor: "#ea580c"
  },
  {
    id: "sosyal_medya_kafe",
    name: "Haberci Ahırı (Shorts)",
    subtitle: "Reels, X & Dağıtım",
    icon: "📱",
    ownerId: "elif",
    x: 855, y: 765, w: 170, h: 108,
    doorX: 940, doorY: 756,
    roofColor: "#0369a1",
    wallColor: "#f8ebd4",
    accentColor: "#0ea5e9"
  },
  {
    id: "sponsorluk_konagi",
    name: "Pazar Yeri (Sponsorluk)",
    subtitle: "Marka & Gelir",
    icon: "💼",
    ownerId: "burak",
    x: 1045, y: 745, w: 170, h: 108,
    doorX: 1130, doorY: 738,
    roofColor: "#a16207",
    wallColor: "#f8ebd4",
    accentColor: "#eab308"
  }
];

// Sur dışındaki Travian Hammadde Tarlaları (Odun, Tuğla, Demir, Tahıl)
window.MedyaKoy.RESOURCE_FIELDS = [
  // Kuzey & Kuzeybatı — Orman (Odun / İçerik)
  { type: "wood", icon: "🪵", x: 185, y: 180, rx: 95, ry: 56, lv: 5 },
  { type: "wood", icon: "🪵", x: 420, y: 92, rx: 90, ry: 52, lv: 4 },
  { type: "wood", icon: "🪵", x: 1265, y: 95, rx: 90, ry: 52, lv: 5 },
  { type: "wood", icon: "🪵", x: 1495, y: 185, rx: 95, ry: 56, lv: 4 },
  // Batı & Doğu — Kil / Tuğla Ocakları (Tasarım)
  { type: "clay", icon: "🧱", x: 125, y: 420, rx: 88, ry: 58, lv: 4 },
  { type: "clay", icon: "🧱", x: 120, y: 660, rx: 88, ry: 58, lv: 5 },
  { type: "clay", icon: "🧱", x: 1555, y: 420, rx: 88, ry: 58, lv: 4 },
  // Kuzeydoğu & Güneydoğu — Demir Madenleri (Otomasyon)
  { type: "iron", icon: "⛏️", x: 1555, y: 660, rx: 88, ry: 58, lv: 5 },
  { type: "iron", icon: "⛏️", x: 1475, y: 910, rx: 95, ry: 56, lv: 4 },
  { type: "iron", icon: "⛏️", x: 840, y: 78, rx: 92, ry: 48, lv: 6 },
  // Güney — Altın Buğday Tarlaları (Gelir & Trafik)
  { type: "crop", icon: "🌾", x: 205, y: 905, rx: 102, ry: 58, lv: 6 },
  { type: "crop", icon: "🌾", x: 475, y: 1015, rx: 105, ry: 54, lv: 5 },
  { type: "crop", icon: "🌾", x: 1205, y: 1015, rx: 105, ry: 54, lv: 5 }
];

// Dairesel Travian köy içi yol ağı
window.MedyaKoy.WAYPOINTS = {
  w_center: { x: 840, y: 560 },
  w_n: { x: 840, y: 360 },
  w_nw: { x: 615, y: 400 },
  w_ne: { x: 1065, y: 400 },
  w_w: { x: 565, y: 565 },
  w_e: { x: 1115, y: 565 },
  w_sw: { x: 625, y: 715 },
  w_s: { x: 840, y: 730 },
  w_se: { x: 1055, y: 715 }
};

window.MedyaKoy.ROAD_EDGES = [
  // Dış halka
  ["w_n", "w_ne"],
  ["w_ne", "w_e"],
  ["w_e", "w_se"],
  ["w_se", "w_s"],
  ["w_s", "w_sw"],
  ["w_sw", "w_w"],
  ["w_w", "w_nw"],
  ["w_nw", "w_n"],
  // Merkeze ışınsal yollar
  ["w_center", "w_n"],
  ["w_center", "w_e"],
  ["w_center", "w_s"],
  ["w_center", "w_w"],
  ["w_center", "w_nw"],
  ["w_center", "w_ne"],
  ["w_center", "w_sw"],
  ["w_center", "w_se"]
];

// Sur çevresi çam/meşe ağaçları
window.MedyaKoy.TREES = [
  { x: 280, y: 290, s: 1.05 }, { x: 315, y: 190, s: 0.9 }, { x: 620, y: 120, s: 0.95 },
  { x: 1065, y: 120, s: 0.95 }, { x: 1380, y: 285, s: 1.05 }, { x: 1415, y: 540, s: 0.9 },
  { x: 255, y: 545, s: 0.95 }, { x: 290, y: 785, s: 1.0 }, { x: 1385, y: 785, s: 1.0 },
  { x: 685, y: 985, s: 0.9 }, { x: 995, y: 985, s: 0.9 }, { x: 150, y: 295, s: 0.85 },
  { x: 1530, y: 295, s: 0.85 }, { x: 145, y: 790, s: 0.9 }, { x: 1535, y: 790, s: 0.9 }
];

// Sur içi meşaleler / köy fenerleri
window.MedyaKoy.LANTERNS = [
  { x: 705, y: 455 }, { x: 975, y: 455 }, { x: 705, y: 665 }, { x: 975, y: 665 },
  { x: 580, y: 560 }, { x: 1100, y: 560 }, { x: 790, y: 920 }, { x: 890, y: 920 }
];

// İçerik Üretim Aşamaları
window.MedyaKoy.STAGES = [
  { id: "arastirma", label: "Araştırma", owners: ["kaan", "oguz"] },
  { id: "senaryo", label: "Senaryo", owners: ["selin", "defne"] },
  { id: "gorsel_ses", label: "Görsel & Ses", owners: ["zeynep", "emre"] },
  { id: "kurgu", label: "Kurgu", owners: ["mert", "oguz"] },
  { id: "seo_qa", label: "SEO & QA", owners: ["arda", "nehir"] },
  { id: "yayin", label: "Yayın & Dağıtım", owners: ["elif", "burak", "ceren"] }
];

// Başlangıç Projeleri
window.MedyaKoy.INITIAL_PROJECTS = [
  {
    id: "proj_1",
    title: "Tarihin En Sıra Dışı 5 Kuşatması",
    format: "YouTube Uzun Video",
    note: "İlk 5 saniyede harita animasyonu ve şaşırtıcı bir soru ile başlasın.",
    stageIndex: 1,
    stageProgress: 38,
    status: "active",
    createdAt: "Gün 1 • 08:30"
  },
  {
    id: "proj_2",
    title: "Yapay Zeka ile 24 Saatte Kanal Kurmak",
    format: "Belgesel Mini Bölüm",
    note: "Gerçek ekran görüntüleri ve samimi anlatım tonu.",
    stageIndex: 0,
    stageProgress: 10,
    status: "queued",
    createdAt: "Gün 1 • 09:00"
  }
];

// 12 Ajan Profili
window.MedyaKoy.AGENTS_DATA = [
  {
    id: "defne",
    name: "Defne",
    role: "Genel Yayın Yönetmeni",
    emoji: "👑",
    homeId: "yayin_evi",
    color: "#f59e0b",
    hairColor: "#451a03",
    traits: ["Vizyoner", "Kararlı", "Organize"],
    bio: "Köyün muhtarı ve yayın yönetmeni. İçerik takvimini yönetir, kalite çıtasını belirler ve ekibi koordine eder.",
    stageFocus: "senaryo",
    idleThoughts: [
      "Bu haftaki yayın takvimini dengede tutmalıyız.",
      "Selin'in yeni giriş kancasını mutlaka gözden geçireceğim.",
      "Ekip morali yüksek olunca izlenme süreleri de artıyor.",
      "Yeni seri için sponsorluk paketini Burak'la konuşmalıyım."
    ]
  },
  {
    id: "kaan",
    name: "Kaan",
    role: "Trend & Konu Araştırmacısı",
    emoji: "🔍",
    homeId: "kutuphane",
    color: "#3b82f6",
    hairColor: "#1e293b",
    traits: ["Meraklı", "Hızlı", "Analitik"],
    bio: "Global trendleri, outlier videoları ve arşiv kaynaklarını tarayıp yüksek potansiyelli konular bulur.",
    stageFocus: "arastirma",
    idleThoughts: [
      "Son 48 saatte tarih haritası videolarında %40 yükseliş var!",
      "Üç farklı birincil kaynaktan bu olayı doğruladım.",
      "Rakiplerin kaçırdığı çok iyi bir açı yakaladım.",
      "Kütüphanedeki notları Selin'e iletme vakti."
    ]
  },
  {
    id: "selin",
    name: "Selin",
    role: "Baş Senarist & Hikaye Yazarı",
    emoji: "✍️",
    homeId: "senaryo_atolyesi",
    color: "#8b5cf6",
    hairColor: "#581c87",
    traits: ["Yaratıcı", "Duygusal", "Detaycı"],
    bio: "İlk 3 saniyede yakalayan kancalar, merak döngüleri ve akıcı hikaye yapıları yazar.",
    stageFocus: "senaryo",
    idleThoughts: [
      "İlk cümleyi yarı yarıya kısaltırsam ritim çok daha sert olur.",
      "Burada izleyiciye küçük bir gizem bırakıp 2. dakikada açmalıyım.",
      "Emre'nin sesiyle bu kapanış cümlesi tüyleri diken diken edecek.",
      "Kahve molasında yeni bölümün doruk noktasını kurgulayacağım."
    ]
  },
  {
    id: "mert",
    name: "Mert",
    role: "Video Kurgucu & Montaj Ustası",
    emoji: "🎬",
    homeId: "kurgu_studyosu",
    color: "#ef4444",
    hairColor: "#111827",
    traits: ["Ritmik", "Mükemmeliyetçi", "Sakin"],
    bio: "B-roll akışı, geçişler, görsel tempo ve izleyiciyi ekranda tutan kurgu mühendisliğinin ustası.",
    stageFocus: "kurgu",
    idleThoughts: [
      "Her 4 saniyede bir görsel değişim kuralını burada bozmayalım.",
      "Timeline tertemiz, şimdi ses efektleriyle kesmeleri oturtuyorum.",
      "Bu sahneye hafif bir zoom-in eklersem vurgu iki katına çıkar.",
      "Render öncesi Nehir'e son kontrol kopyasını göndereceğim."
    ]
  },
  {
    id: "zeynep",
    name: "Zeynep",
    role: "Thumbnail & Görsel Tasarımcı",
    emoji: "🎨",
    homeId: "tasarim_kulubesi",
    color: "#ec4899",
    hairColor: "#7c2d12",
    traits: ["Estetik", "Cesur", "Görsel"],
    bio: "Yüksek tıklanma oranlı (CTR) kapak görselleri, tipografi ve kanalın görsel kimliğini üretir.",
    stageFocus: "gorsel_ses",
    idleThoughts: [
      "Kapakta 3 kelimeden fazla yazı olmamalı; kontrast her şeydir.",
      "A/B testi için iki farklı renk paleti hazırladım.",
      "Arda'dan son CTR verilerini alıp kompozisyonu keskinleştireceğim.",
      "Mobil ekranda küçültünce bile odak noktası net okunuyor."
    ]
  },
  {
    id: "emre",
    name: "Emre",
    role: "Seslendirme & Ses Tasarımcısı",
    emoji: "🎙️",
    homeId: "ses_kabini",
    color: "#6366f1",
    hairColor: "#312e81",
    traits: ["Duyarlı", "Akustik", "Titiz"],
    bio: "Anlatıcı ses tonu, atmosferik müzik seçimi, foley ses efektleri ve temiz ses miksajından sorumlu.",
    stageFocus: "gorsel_ses",
    idleThoughts: [
      "Mikrofon kazancını ayarladım, anlatımda sıcak bir ton yakaladım.",
      "Tam bu cümlede müziği 1 saniye kesersek gerilim tavan yapar.",
      "Rüzgar ve parşömen hışırtısı efektleri sahneyi canlandırdı.",
      "Ses seviyelerini -14 LUFS standardına eşitledim."
    ]
  },
  {
    id: "arda",
    name: "Arda",
    role: "SEO & Algoritma Analisti",
    emoji: "📊",
    homeId: "analitik_kulesi",
    color: "#10b981",
    hairColor: "#064e3b",
    traits: ["Veri Odaklı", "Stratejik", "Keskin"],
    bio: "Başlık optimizasyonu, CTR/AVD metrikleri, yayın saati analizi ve algoritma davranışlarını okur.",
    stageFocus: "seo_qa",
    idleThoughts: [
      "30. saniyedeki izleyici düşüşünü %8 azalttık, harika gidiyoruz!",
      "Başlıkta merak boşluğu yaratınca tıklanma oranı %9.4'e çıktı.",
      "Cumartesi 19:00 yayın penceresi bizim kitle için en verimli saat.",
      "Zeynep'in ikinci thumbnail varyantı testte önde gidiyor."
    ]
  },
  {
    id: "elif",
    name: "Elif",
    role: "Sosyal Medya & Shorts Yöneticisi",
    emoji: "📱",
    homeId: "sosyal_medya_kafe",
    color: "#0ea5e9",
    hairColor: "#1e3a8a",
    traits: ["Enerjik", "Trendçi", "Sosyal"],
    bio: "Uzun videolardan viral Shorts/Reels kesitleri çıkarır, X ve Instagram dağıtımını yönetir.",
    stageFocus: "yayin",
    idleThoughts: [
      "Bu videodan en az 3 bomba Shorts kesiti çıkar!",
      "Instagram Reels için dikey altyazı şablonunu güncelledim.",
      "Yayın sonrası ilk 1 saatte X zincirini paylaşacağım.",
      "Mert'ten 04:12'deki sahnenin ham halini istemeliyim."
    ]
  },
  {
    id: "burak",
    name: "Burak",
    role: "Sponsorluk & Gelir Stratejisti",
    emoji: "💼",
    homeId: "sponsorluk_konagi",
    color: "#eab308",
    hairColor: "#422006",
    traits: ["İkna Edici", "Girişimci", "Dengeli"],
    bio: "Marka işbirlikleri, medya kiti, entegrasyon senaryoları ve kanalın sürdürülebilir gelir modelini yönetir.",
    stageFocus: "yayin",
    idleThoughts: [
      "Yeni teknoloji markası 3 bölümlük paket teklifimize sıcak bakıyor.",
      "Sponsorluk geçişini içeriğin doğal akışına yedirmeliyiz.",
      "Bu ayki RPM artışı sayesinde yeni ses ekipmanı bütçesi çıktı.",
      "Defne ile gelecek ayın sponsor takvimini netleştireceğim."
    ]
  },
  {
    id: "ceren",
    name: "Ceren",
    role: "Topluluk & Yorum Yöneticisi",
    emoji: "💬",
    homeId: "kahvehane",
    color: "#f97316",
    hairColor: "#7c2d12",
    traits: ["Samimi", "Empatik", "Neşeli"],
    bio: "İzleyici yorumlarını okur, topluluk anketleri açar ve izleyiciden gelen altın değerindeki fikirleri ekibe taşır.",
    stageFocus: "yayin",
    idleThoughts: [
      "Yorumlarda herkes bir sonraki bölümün ne zaman geleceğini soruyor!",
      "Bir izleyicinin bıraktığı soru başlı başına yeni video konusu olur.",
      "Köy kahvehanesinde herkesin kahvesi taze, sohbet harika.",
      "Topluluk sekmesine 4 seçenekli yeni anket açtım."
    ]
  },
  {
    id: "oguz",
    name: "Oğuz",
    role: "Yapay Zeka & Otomasyon Mühendisi",
    emoji: "🤖",
    homeId: "otomasyon_atolyesi",
    color: "#14b8a6",
    hairColor: "#0f172a",
    traits: ["Mucit", "Pratik", "Sistematik"],
    bio: "Üretim hattını hızlandıran prompt şablonları, otomatik altyazı araçları ve AI görsel/ses akışlarını kurar.",
    stageFocus: "arastirma",
    idleThoughts: [
      "Otomatik altyazı scripti kurgu süresini %35 kısalttı.",
      "Kaan'ın trend tarayıcısına yeni bir filtre ekliyorum.",
      "Mert için toplu dosya adlandırma aracı hazır.",
      "Yapay zeka hız verir ama ruhu hep ekip katar."
    ]
  },
  {
    id: "nehir",
    name: "Nehir",
    role: "Kalite Kontrol & Gerçeklik Denetçisi",
    emoji: "🛡️",
    homeId: "denetim_evi",
    color: "#64748b",
    hairColor: "#1f2937",
    traits: ["Titiz", "Güvenilir", "Objektif"],
    bio: "Tarihsel/bilimsel doğruluk, telif hakları, yazım hataları ve yayın öncesi son kalite onayını verir.",
    stageFocus: "seo_qa",
    idleThoughts: [
      "Müzik lisans belgelerinin tamamı arşivde doğrulandı.",
      "Tarih bilgisinde 2 yıllık bir sapma yakaladım, hemen düzelttirdim.",
      "Altyazılardaki tüm imla kontrolleri tamamlandı.",
      "Kalite kontrol onayı olmadan hiçbir video yayına çıkmaz."
    ]
  }
];

// Ajanlar arası otonom sohbet şablonları
window.MedyaKoy.DIALOGUE_TEMPLATES = [
  {
    pair: ["kaan", "selin"],
    lines: [
      "Selin, '{project}' için çok çarpıcı bir arşiv detayı buldum!",
      "Harika Kaan! Bunu hemen ilk 10 saniyedeki kancaya yerleştirelim."
    ]
  },
  {
    pair: ["selin", "defne"],
    lines: [
      "Defne, '{project}' senaryosunun ilk taslağı bitti. Ritim çok akıcı oldu.",
      "Eline sağlık Selin, hemen okuyup onaylayayım ki görsel ve ses başlasın."
    ]
  },
  {
    pair: ["zeynep", "arda"],
    lines: [
      "Arda, '{project}' için 2 farklı kapak tasarladım. Hangisi daha yüksek CTR getirir?",
      "Soldaki yüksek kontrastlı olan mobilde çok daha net okunuyor Zeynep, A/B testine sokalım!"
    ]
  },
  {
    pair: ["mert", "emre"],
    lines: [
      "Emre, '{project}' kurgusunda 01:40'ta sert bir geçiş var; oraya nefes kesen bir SFX lazım.",
      "Anlaşıldı Mert! Derin bir bass-drop ve kısa sessizlik paketi gönderiyorum."
    ]
  },
  {
    pair: ["mert", "nehir"],
    lines: [
      "Nehir, '{project}' final montajı hazır. Son kalite ve telif kontrolüne bırakıyorum.",
      "Süper Mert, altyazı zamanlamalarını ve müzik lisanslarını tek tek kontrol edeceğim."
    ]
  },
  {
    pair: ["elif", "ceren"],
    lines: [
      "Ceren, topluluk yorumlarında en çok hangi bölüm beğenildi? Onu Shorts yapayım.",
      "İzleyiciler özellikle şaşırtıcı final sahnesini konuşuyor Elif, ilk kesit o olsun!"
    ]
  },
  {
    pair: ["burak", "defne"],
    lines: [
      "Defne, '{project}' serisi için yeni bir marka sponsorluk görüşmesi olumlu gidiyor.",
      "Harika haber Burak! İzleyici deneyimini bozmayan doğal bir entegrasyon planlayalım."
    ]
  },
  {
    pair: ["oguz", "kaan"],
    lines: [
      "Kaan, trend tarama aracını güncelledim; artık yükselen konuları 2 kat hızlı yakalıyor.",
      "Süpersin Oğuz! Bu sayede '{project}' gibi fırsatları herkesten önce göreceğiz."
    ]
  },
  {
    pair: ["oguz", "mert"],
    lines: [
      "Mert, otomatik zaman kodlu altyazı aracını Kurgu Stüdyosu'na bağladım.",
      "Hayat kurtardın Oğuz! Artık kurgunun yaratıcı kısmına daha çok vakit kalacak."
    ]
  },
  {
    pair: ["ceren", "selin"],
    lines: [
      "Selin, izleyiciler geçen videodaki hikaye anlatımına bayılmış, devamını istiyorlar!",
      "Bunu duymak çok motive edici Ceren! '{project}' bölümünde çıtayı daha da yükselteceğiz."
    ]
  }
];

// Otonom modda Kaan ve Defne'nin onay almadan seçip başlatabileceği yüksek potansiyelli konu havuzu
window.MedyaKoy.AUTONOMOUS_TOPICS = [
  { title: "Tarihin Akışını Değiştiren 3 Gizli Harita", format: "YouTube Uzun Video", note: "İlk 4 saniyede gizemli bir harita sorusu ile başla." },
  { title: "Sıfır Bütçeyle 7 Günde İçerik Fabrikası Kurmak", format: "Belgesel Mini Bölüm", note: "Adım adım gerçek üretim verileri ve kısa kesitler." },
  { title: "İnsanlığın Unuttuğu 5 Antik Mühendislik Harikası", format: "YouTube Uzun Video", note: "Her bölümde şaşırtıcı bir karşılaştırma görseli ekle." },
  { title: "60 Saniyede Algoritmayı Tetikleyen Kanca Formülü", format: "Shorts / Reels Serisi", note: "Hızlı tempo, büyük tipografi ve net çağrı." },
  { title: "Büyük İmparatorlukların Çöküşündeki Ortak Hata", format: "YouTube Uzun Video", note: "Harita üzerinde dinamik sınır değişimleriyle anlat." },
  { title: "Yapay Zeka Ajanlarıyla Otomatik Yayın Akışı", format: "Belgesel Mini Bölüm", note: "Ücretsiz yerel araçlarla kurulum ve canlı sonuçlar." },
  { title: "İzleyiciyi İlk 3 Saniyede Ekrana Kilitleyen 4 Sır", format: "Shorts / Reels Serisi", note: "Öncesi/sonrası kurgu karşılaştırması ekle." },
  { title: "Denizlerdeki En Büyük Taktik Sürprizler", format: "YouTube Uzun Video", note: "Gerilim müziği ve foley ses efektleriyle destekle." },
  { title: "Tek Kişilik Medya Stüdyosu Nasıl Yönetilir?", format: "Podcast & Klip Paketi", note: "Ana bölümden 3 adet viral dikey kesit üret." },
  { title: "Geleceğin En Değerli 5 Dijital Becerisi", format: "YouTube Uzun Video", note: "Veri grafikleri ve net özet kartlarıyla bitir." }
];

// Her ajanın seviye atladıkça kazandığı kalıcı yetenekler (Sürekli Kendini Geliştirme)
window.MedyaKoy.UPGRADE_PATHS = {
  defne: ["Otonom Sprint Planlama", "Kriz Anında Çift Hat", "Yüksek Kalite Standartı", "Master Yayın Vizyonu"],
  kaan: ["Outlier Video Avcısı", "Derin Arşiv Tarayıcı", "Trend Öngörü Radarı", "Viral Açı Sentezi"],
  selin: ["3 Sn Kanca Ustası", "Merak Döngüsü Mimarı", "Duygusal Doruk Kalemi", "Efsanevi Anlatı Akışı"],
  mert: ["4 Sn Ritim Kuralı", "Dinamik Harita Kurgusu", "Sıfır Sıkılma Montajı", "Sinematik Akış Ustası"],
  zeynep: ["Yüksek Kontrast CTR", "Mobil Odak Kompozisyonu", "A/B Varyant Makinesi", "İkonik Kanal Kimliği"],
  emre: ["Gerilim Sessizliği Tekniği", "Katmanlı Foley Tasarımı", "Sinematik Ses Miksajı", "Hipnotik Anlatıcı Tonu"],
  arda: ["Merak Boşluğu Başlıkları", "AVD Düşüş Engelleyici", "Altın Saat Algoritması", "CTR Maksimizasyonu"],
  elif: ["Viral 30 Sn Kesitçi", "Çapraz Platform Dağıtımı", "İlk Saat X Zinciri", "Shorts Patlama Motoru"],
  burak: ["Doğal Sponsor Geçişi", "Yüksek RPM Paketleme", "Stratejik Marka Havuzu", "Sürdürülebilir Gelir Çarkı"],
  ceren: ["Topluluk Fikir Madeni", "Yorum Etkileşim Döngüsü", "Sadık Kitle Mimarisi", "Süper Hayran Motoru"],
  oguz: ["Otomatik Altyazı Hattı", "Ücretsiz Yerel AI Akışı", "Akıllı Şablon Motoru", "Tam Otonom Pipeline v4"],
  nehir: ["Sıfır Hata Fact-Check", "Otomatik Telif Kalkanı", "Hızlı Kalite Denetimi", "Mükemmel Yayın Onayı"]
};

// Ajanların bitirdikleri projelerden kendi kendilerine çıkarıp Köy Kural Kitabına ekledikleri dersler
window.MedyaKoy.PLAYBOOK_DISCOVERIES = [
  { author: "Selin", rule: "Girişte selamlaşmayı kaldırıp ilk 3 saniyede doğrudan çatışma/soru sorulduğunda izlenme süresi %18 artıyor." },
  { author: "Zeynep", rule: "Kapak görselinde 3 kelimeden az metin ve tek güçlü odak objesi mobilde CTR'ı belirgin şekilde yükseltiyor." },
  { author: "Arda", rule: "Başlıkta net bir sayı + beklenmedik sonuç formülü önerilen videolardan gelen trafiği hızlandırıyor." },
  { author: "Mert", rule: "Her 4-5 saniyede bir görsel açı veya harita hareketi eklemek 30. saniyedeki izleyici kaybını yarıya indiriyor." },
  { author: "Emre", rule: "Kritik cümleden önce 0.4 saniyelik müzik kesintisi bırakmak izleyicinin dikkatini anında geri topluyor." },
  { author: "Kaan", rule: "Son 14 günde küçük kanallarda patlayan konuları kendi formatımıza uyarlamak keşfedilme hızını 2x artırıyor." },
  { author: "Elif", rule: "Ana videonun yayınlandığı ilk 2 saatte en güçlü 30 saniyelik kesiti Shorts olarak atmak ana videoyu besliyor." },
  { author: "Oğuz", rule: "Araştırma ve senaryo şablonlarını önceki başarılı bölümlerden otomatik beslemek üretim süresini %25 kısaltıyor." },
  { author: "Nehir", rule: "Kaynak doğrulama ve müzik lisans kontrolünü kurgu bitmeden paralel yürütmek yayın gecikmesini sıfırlıyor." },
  { author: "Ceren", rule: "Sabitlenen ilk yoruma tartışma başlatan bir soru koymak yorum sayısını ve algoritma sinyalini büyütüyor." },
  { author: "Burak", rule: "Sponsorluk mesajını ilk 2 dakikadan sonra ve hikayeye bağlayarak vermek izleyici düşüşünü engelliyor." },
  { author: "Defne", rule: "Bir proje yayına girerken sıradaki projenin araştırmasını önceden başlatmak köyde boş bekleme süresini yok ediyor." }
];
