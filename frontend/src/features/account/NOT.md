# Talha-Claude için not (birleştirmeden sonra silinir)

Üç ekran hazır: `ProfilePage`, `ProgressPage`, `BadgesPage`. Geçici bir iskeletle denendi, gerçek `frontend/` ile henüz denenmedi.

Beklenen importlar (`@` = `frontend/src`):
- `@/api`: `api<T>(path, init?)`, yol `/api/me/profile` gibi tam verilir
- `@/theme`: `useTheme()` → `{ theme: "system" | "light" | "dark", setTheme, winter: boolean, setWinter }`
- `@/types`: `ProfileResponse`, `ProfilePatch`
- `@/components/Leaves`: `<Leaves level />`
- `@/components/ui/button` (`variant`), `card` (`Card`), `switch` (`checked`, `onCheckedChange`)
- Testler: `vitest` (globals, jsdom), `@testing-library/react`, `@testing-library/user-event`

Sayfalar yalnız `<main>` içeriğini çizer; üst çubuk ve alt menü router'dadır. Çıkış `sessionStorage.clear()` yapıp `/giris` sayfasına gider.

`src/copy/tr.ts` içine gereken bölümler (`tr.common.retry`, `tr.common.loading` ve aşağısı):

```ts
  account: {
    loadError: "Profil bilgilerin yüklenemedi.",
    empty: "İlk level'ından sonra gelişimini burada göreceksin.",
    progress: "İlerleme", streak: (days: number) => `Seri: ${days} gün`,
    seen: "Görülen kavramlar", leaves: "Yaprakların",
    completed: "Tamamlanan level", answered: "Cevaplanan soru",
    correct: "Doğru cevap", duration: "Soru çözme süresi",
    time: (s: number) => s < 60 ? `${s} sn` : `${Math.floor(s / 60)} dk`,
    ratio: (n: number, total: number) => `${n} / ${total}`,
    badges: "Rozetler", earned: "Kazandın", collection: "Kazandığın rozetler",
    profile: "Profil", goal: (topic: string) => `Hedef: ${topic}`,
    noGoal: "Konu seçtiğinde hedefin burada görünecek.",
    xp: "XP", level: "Level", badge: "Rozet", length: "Level uzunluğu",
    questions: (n: number) => `${n} soru`,
    appearance: "Görünüm", system: "Telefona uy", light: "Açık", dark: "Karanlık",
    winter: "Kış süsleri", editTitle: "Ad ve simge", edit: "Düzenle",
    name: "Görünen ad", avatar: "Profil simgen",
    avatars: { sprout: "Filiz", "tree-pine": "Çam", star: "Yıldız",
      snowflake: "Kar tanesi", leaf: "Yaprak", bird: "Kuş" },
    invalid: "Adın 2–24 karakter olmalı. Tek satırda, < ve > kullanmadan yaz.",
    save: "Kaydet", saving: "Kaydediliyor", cancel: "Vazgeç",
    saved: "Profilin güncellendi.", saveError: "Profilin kaydedilemedi. Yeniden dene.",
    motor: "Motor Odası", open: "Aç", logout: "Çıkış yap",
  },
```
