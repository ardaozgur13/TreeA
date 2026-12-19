// UI-9: ham HTML yok, token yalnız sessionStorage'da, dış kaynak yok.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..', '..')
const src = path.join(root, 'src')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f)
    return statSync(p).isDirectory() ? files(p) : [p]
  })
}

const appFiles = files(src).filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes(`${path.sep}test${path.sep}`))

describe('tarayıcı güvenliği', () => {
  it('dangerouslySetInnerHTML ve innerHTML kullanılmıyor', () => {
    const bad = appFiles.filter((f) => /dangerouslySetInnerHTML|\.innerHTML\s*=|outerHTML|insertAdjacentHTML|document\.write/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })

  it('eval ve new Function yok', () => {
    const bad = appFiles.filter((f) => /\beval\(|new Function\(/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })

  it('token yalnız sessionStorage içinde; localStorage yalnız tema anahtarları', () => {
    for (const f of appFiles) {
      const text = readFileSync(f, 'utf8')
      for (const m of text.matchAll(/localStorage\.(?:setItem|getItem)\(([^,)]+)/g)) {
        expect([`THEME_KEY`, `WINTER_KEY`]).toContain(m[1].trim())
      }
    }
    const session = readFileSync(path.join(src, 'session.ts'), 'utf8')
    expect(session).toMatch(/sessionStorage\.setItem/)
    expect(session).not.toMatch(/localStorage\./)
  })

  it('token adrese ve loga yazılmıyor', () => {
    const bad = appFiles.filter((f) => /console\.(log|info|debug|warn|error)/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
    const api = readFileSync(path.join(src, 'api.ts'), 'utf8')
    expect(api).not.toMatch(/[?&]token=/)
  })

  it('dış kaynak yok (CDN, font, analitik)', () => {
    const html = readFileSync(path.join(root, 'index.html'), 'utf8')
    expect(html).not.toMatch(/(src|href)="https?:\/\//)
    // Sayfaya gömülü betik yok: her <script> bir src taşır.
    for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
      expect(m[1]).toMatch(/src="\//)
      expect(m[2].trim()).toBe('')
    }
    const bad = appFiles.filter((f) => /https?:\/\/(?!www\.w3\.org)/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })

  it('tema betiği ayrı dosyada', () => {
    const theme = readFileSync(path.join(root, 'public', 'theme.js'), 'utf8')
    expect(theme).toMatch(/data-theme/)
  })
})
