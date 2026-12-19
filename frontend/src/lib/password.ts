// Şifre gücü: 0 zayıf, 1 orta, 2 güçlü. 8 karakterden kısası her zaman zayıftır.
export const MIN_PASSWORD = 8

export function passwordStrength(pw: string): 0 | 1 | 2 {
  if (pw.length < MIN_PASSWORD) return 0
  const kinds = [/[a-zçğıöşü]/, /[A-ZÇĞİÖŞÜ]/, /\d/, /[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/].filter((r) => r.test(pw)).length
  const repeated = /^(.)\1+$/.test(pw) || /^(?:0123|1234|abcd|qwer|sifre|şifre|password)/i.test(pw)
  if (repeated) return 0
  if ((pw.length >= 12 && kinds >= 3) || (pw.length >= 10 && kinds === 4)) return 2
  if (kinds >= 2) return 1
  return 0
}
