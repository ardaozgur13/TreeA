// Bütün arayüz metinleri burada (bölüm 5, ses tonu). Sayfalarda metin yazılmaz.
// Öğrenciye giden hiçbir metinde etiket adı, "yanılgı" ya da kavram puanı geçmez.
// `motor` bölümü yalnız yetkili rollere görünür; yasak söz testinin dışındadır.

/** Sayıya belirtme hâli iyelik eki: 7'sini, 6'sını, 3'ünü, 10'unu. Sayının okunuşundaki son kelimeye göre seçilir. */
function accusative(n: number): string {
  const ones = ['ını', 'ini', 'sini', 'ünü', 'ünü', 'ini', 'sını', 'sini', 'ini', 'unu']
  const tens = ['', 'unu', 'sini', 'unu', 'ını', 'sini', 'ını', 'ini', 'ini', 'ını']
  const a = Math.abs(Math.trunc(n))
  if (a === 0) return 'ını'
  if (a % 10) return ones[a % 10]
  if (a % 100) return tens[(a / 10) % 10]
  return a % 1000 ? 'ünü' : 'ini'
}

export const tr = {
  app: {
    name: 'TreeWay',
    tagline: 'Herkes aynı kökten başlar, herkes kendi dalında büyür.',
  },

  common: {
    loading: 'Yükleniyor',
    retry: 'Yeniden dene',
    close: 'Kapat',
    cancel: 'Vazgeç',
    back: 'Geri',
    continue: 'Devam',
    errorTitle: 'Bir şeyler ters gitti',
    errorNetwork: 'Sunucuya ulaşamadık. Bağlantını kontrol edip yeniden dene.',
    errorUnknown: 'Beklenmeyen bir durum oldu. Biraz sonra yeniden dene.',
    sessionExpired: 'Oturumun bitti, yeniden giriş yap.',
    xp: (n: number) => `${n} XP`,
    xpLabel: 'XP',
    preparedBadge: 'Hazır soru',
    aiPrepared: 'AI ile önceden üretildi',
  },

  nav: {
    learn: 'Öğren',
    progress: 'İlerleme',
    badges: 'Rozetler',
    profile: 'Profil',
    menu: 'Ana menü',
  },

  topbar: {
    motor: 'Motor Odası',
    xpAria: (n: number) => `Toplam ${n} XP`,
  },

  leaves: {
    status: ['Henüz açılmadı', 'Öğreniliyor', 'Öğreniliyor', 'Pekişti'] as const,
    aria: (n: number) => `3 yapraktan ${n} tanesi dolu`,
  },

  login: {
    title: 'Hoş geldin',
    subtitle: 'Herkes aynı kökten başlar, herkes kendi dalında büyür.',
    jury: 'Jüri olarak gir',
    demoAyse: 'Demo: Ayşe',
    demoMehmet: 'Demo: Mehmet',
    or: 'ya da hesabınla gir',
    username: 'Kullanıcı adı',
    password: 'Şifre',
    submit: 'Giriş yap',
    submitting: 'Giriliyor',
    passwordNote: 'Başka yerde kullandığın şifreyi yazma.',
    failed: 'Kullanıcı adı ya da şifre uymadı.',
    demoFailed: 'Demo hesabı şu an açılamadı. Biraz sonra yeniden dene.',
  },

  start: {
    title: 'Ne öğrenmek istersin?',
    topicLabel: 'Konu',
    topicPlaceholder: 'Örneğin: Python ile makine öğrenmesine giriş',
    topicDefault: 'Python ile makine öğrenmesine giriş',
    topicHelp: 'Python ve makine öğrenmesi için hazır bir harita var. Başka bir konu yazarsan yalnız haritası çıkar.',
    lengthLabel: 'Level uzunluğu',
    lengths: [
      { value: 2, title: 'Hızlı', detail: '2 soru' },
      { value: 3, title: 'Standart', detail: '3 soru' },
      { value: 4, title: 'Uzun', detail: '4 soru' },
    ] as const,
    submit: 'Başla',
    submitting: 'Harita hazırlanıyor',
    unsupportedTitle: 'Bu konunun haritası hazır',
    unsupportedText: 'Bu konu için şimdilik yalnız kavram haritası var. Soru üretimi Python ve makine öğrenmesinde açık.',
  },

  placement: {
    title: 'Seni biraz tanıyalım',
    subtitle: 'Dört kısa soru. Bilmediğin yerde "Bilmiyorum" de, sorun değil.',
    progress: (i: number, n: number) => `${i} / ${n}`,
    question: 'Bu kod ekrana ne yazar?',
    dontKnow: 'Bilmiyorum',
    next: 'Sonraki',
    finish: 'Bitir',
    sending: 'Gönderiliyor',
  },

  tree: {
    title: 'Ağacın',
    start: 'Başla',
    preparing: 'Dalın hazırlanıyor',
    nextBranch: 'Sonraki dal cevaplarınla şekillenecek',
    goal: 'Hedef',
    goalAria: 'Hedef: kavram listesini aç',
    olderLevels: (n: number) => `Önceki ${n} level`,
    hideOlder: 'Eski level\'ları gizle',
    doneSummary: (correct: number, total: number, xp: number) => `${correct} / ${total} doğru, ${xp} XP`,
    doneAria: (title: string) => `${title}, tamamlandı`,
    activeNote: (steps: number, note: string) => (note ? `${steps} soru, ${note}` : `${steps} soru`),
    doneXp: (xp: number) => `+${xp} XP`,
    emptyTitle: 'Ağacın burada filizlenecek',
    emptyText: 'İlk level hazırlanıyor. Birazdan başlayabilirsin.',
    root: 'Kök',
  },

  home: {
    hello: (name: string) => `Merhaba, ${name}!`,
    goal: (topic: string) => `Hedef: ${topic}`,
    statXp: 'XP',
    statXpSub: 'toplam',
    statLevels: 'Level',
    statLevelsSub: 'tamamlandı',
    statConcepts: 'Kavram',
    statConceptsSub: (total: number) => `/ ${total} görüldü`,
    continueLabel: 'Sıradaki level',
    progress: (done: number, total: number) => `${done} / ${total} soru`,
    start: 'Başla',
    resume: 'Devam et',
    preparing: 'Dalın hazırlanıyor',
    preparingText: 'Son cevaplarına göre yeni sorular tasarlanıyor.',
    pathTitle: 'Yolun',
    pathSub: (n: number) => (n > 0 ? `${n}. level` : 'İlk level'),
    goalNode: 'Hedef',
    nextBranch: 'Sonraki dal cevaplarınla şekillenecek',
    startBubble: 'Başla',
  },

  level: {
    question: 'Bu kod ekrana ne yazar?',
    answer: 'Cevapla',
    sending: 'Gönderiliyor',
    hint: 'İpucu',
    dontKnow: 'Bilmiyorum',
    continue: 'Devam',
    finish: 'Sonucu gör',
    correct: 'Harika!',
    wrongPrefix: 'Doğru cevap:',
    gaveUp: 'Sorun değil, işte cevap:',
    output: 'Çıktı',
    explanation: 'Açıklama',
    preparing: 'Sorun hazırlanıyor',
    preparingText: 'Sıradaki dalın cevaplarına göre hazırlanıyor.',
    openingCardTitle: 'Önce şuna bir bakalım',
    openingCardContinue: 'Soruya geç',
    stepProgress: (i: number, n: number) => `Soru ${i} / ${n}`,
    exitTitle: 'Level\'dan çıkmak istiyor musun?',
    exitText: 'Cevapladığın sorular kayıtlı kalır. Kaldığın yerden devam edebilirsin.',
    exitConfirm: 'Çık',
    exitButton: 'Level\'dan çık',
    shortcuts: '1-4 şık seçer, Enter cevaplar, H ipucunu açar, Esc çıkar.',
    optionAria: (n: string, text: string) => `Şık ${n}: ${text}`,
    correctMark: 'Doğru şık',
    chosenMark: 'Senin seçimin',
    retryAnswer: 'Cevap gönderilemedi. Aynı cevabı yeniden gönder.',
    noStep: 'Bu level\'da açık soru kalmadı.',
    backToTree: 'Ağaca dön',
  },

  summary: {
    title: 'Level tamam!',
    done: (level: string) => `Harika! ${level} tamamlandı`,
    xpLabel: 'Kazanılan XP',
    xp: (n: number) => `+${n}`,
    correct: (c: number, t: number) => `${c} / ${t}`,
    correctLabel: 'Doğru',
    grew: (name: string) => `Dalın büyüdü: ${name}`,
    steady: 'Bunu birlikte pekiştireceğiz',
    solid: 'Pekişti',
    learning: 'Öğreniliyor',
    newBadge: 'Yeni rozet',
    newBadges: (n: number) => (n === 1 ? 'Yeni rozet' : `${n} yeni rozet`),
    next: 'Sıradaki dalın cevaplarına göre hazırlanıyor.',
    backToTree: 'Ağacıma dön',
  },

  side: {
    progress: 'İlerleme',
    recentBadges: 'Son rozetler',
    noBadges: 'İlk rozetin ilk sorundan sonra gelecek.',
    allProgress: 'Tüm ilerleme',
  },

  states: {
    emptyHistory: 'İlk level\'ından sonra gelişimini burada göreceksin.',
    comingSoon: 'Bu sayfa çok yakında burada.',
  },

  // Hesap ekranları (Öztürk-Codex, features/account). Anahtarlar onun notundaki gibi.
  account: {
    progressTitle: 'İlerleme',
    badgesTitle: 'Rozetler',
    profileTitle: 'Profil',
    loadError: 'Profil bilgilerin yüklenemedi.',
    empty: "İlk level'ından sonra gelişimini burada göreceksin.",
    progress: 'İlerleme',
    streak: (days: number) => `Seri: ${days} gün`,
    seen: 'Görülen kavramlar',
    leaves: 'Yaprakların',
    completed: 'Tamamlanan level',
    answered: 'Cevaplanan soru',
    correct: 'Doğru cevap',
    duration: 'Soru çözme süresi',
    time: (s: number) => (s < 60 ? `${s} sn` : `${Math.floor(s / 60)} dk`),
    ratio: (n: number, total: number) => `${n} / ${total}`,
    badges: 'Rozetler',
    earned: 'Kazandın',
    collection: 'Kazandığın rozetler',
    collectionOf: (earned: number, total: number) => `${total} rozetin ${earned}'${accusative(earned)} kazandın`,
    /** Koşul metninde hedef sayısından sonra gelen birim bunlardan biriyse "N birim kaldı" yazılır. */
    badgeUnits: ['level', 'soru', 'kavram'],
    left: (n: number, unit: string) => `${n} ${unit} kaldı`,
    profile: 'Profil',
    goal: (topic: string) => `Hedef: ${topic}`,
    noGoal: 'Konu seçtiğinde hedefin burada görünecek.',
    xp: 'XP',
    level: 'Level',
    badge: 'Rozet',
    length: 'Level uzunluğu',
    questions: (n: number) => `${n} soru`,
    appearance: 'Görünüm',
    system: 'Telefona uy',
    light: 'Açık',
    dark: 'Karanlık',
    winter: 'Kış süsleri',
    editTitle: 'Ad ve simge',
    edit: 'Düzenle',
    name: 'Görünen ad',
    avatar: 'Profil simgen',
    avatars: {
      sprout: 'Filiz',
      'tree-pine': 'Çam',
      star: 'Yıldız',
      snowflake: 'Kar tanesi',
      leaf: 'Yaprak',
      bird: 'Kuş',
    } as Record<string, string>,
    invalid: 'Adın 2–24 karakter olmalı. Tek satırda, < ve > kullanmadan yaz.',
    save: 'Kaydet',
    saving: 'Kaydediliyor',
    cancel: 'Vazgeç',
    saved: 'Profilin güncellendi.',
    saveError: 'Profilin kaydedilemedi. Yeniden dene.',
    motor: 'Motor Odası',
    open: 'Aç',
    logout: 'Çıkış yap',
  },

  mascot: {
    aria: 'Fidan',
  },

  // Yalnız Motor Odası yetkisi olanlar görür. Yasak söz testi bu bölüme bakmaz.
  motor: {
    title: 'Motor Odası',
    subtitle: 'Ajanın kararları, zaman sırasıyla.',
    empty: 'Henüz iz yok. Bir level başladığında burada akacak.',
    hidden: 'Soru cevaplanınca görünür',
    forbidden: 'Bu bölüm yalnızca jüri ve ekip içindir.',
    sensitive: 'hassas',
    payload: 'Ayrıntı',
    level: (id: string) => `Level ${id}`,
    kinds: {
      plan: 'Plan',
      safe_plan: 'Güvenli plan',
      design: 'Tasarım',
      tool_call: 'Araç çağrısı',
      run: 'Çalıştırma',
      reject: 'Ret',
      revise: 'Düzeltme',
      accept: 'Kabul',
      evidence: 'Kanıt',
      update: 'Güncelleme',
      fallback: 'Yedek soru',
    } as Record<string, string>,
  },
} as const

export type Copy = typeof tr
