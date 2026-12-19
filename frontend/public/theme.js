// Açılışta beyaz parlama olmasın diye React'ten önce çalışır (bölüm 4.3).
// NEON: 2050 neon renkleri. Eski renklere dönmek için yalnız bu satırı false yapın.
var NEON = true
;(function () {
  var root = document.documentElement
  var theme = 'system'
  try {
    theme = localStorage.getItem('tw_theme') || 'system'
  } catch (e) {
    /* depolama kapalıysa varsayılan */
  }
  var dark =
    theme === 'dark' ||
    (theme !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  root.setAttribute('data-neon', NEON ? 'on' : 'off')
  // Kış süsleri kaldırıldı.
  root.setAttribute('data-winter', 'off')
})()
