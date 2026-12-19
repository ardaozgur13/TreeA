// Açılışta beyaz parlama olmasın diye React'ten önce çalışır (bölüm 4.3).
(function () {
  var root = document.documentElement
  var theme = 'system'
  var winter = 'on'
  try {
    theme = localStorage.getItem('tw_theme') || 'system'
    winter = localStorage.getItem('tw_winter') || 'on'
  } catch (e) {
    /* depolama kapalıysa varsayılanlar */
  }
  var dark =
    theme === 'dark' ||
    (theme !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  root.setAttribute('data-winter', winter === 'off' ? 'off' : 'on')
})()
