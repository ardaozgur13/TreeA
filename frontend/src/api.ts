// Tek HTTP girişi: api<T>(path, init?). Bölüm 10'daki imza; Öztürk-Codex de bunu kullanır.
// - Token'ı sessionStorage'dan ekler.
// - 401'de oturumu siler ve girişe döner.
// - Hatada sunucunun `detail` metnini taşıyan ApiError fırlatır.
// VITE_MOCK=1 iken istekler contracts/examples verisiyle çalışan sahte API'ye gider (yalnız geliştirme).
import { tr } from './copy/tr'
import { clearSession, getToken } from './session'

export class ApiError extends Error {
  readonly status: number
  readonly detail: string
  constructor(status: number, detail: string) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

export const LOGIN_PATH = '/giris'

function onUnauthorized(): void {
  clearSession()
  if (typeof window !== 'undefined' && window.location.pathname !== LOGIN_PATH) {
    window.location.assign(LOGIN_PATH)
  }
}

function withApiPrefix(path: string): string {
  if (path.startsWith('/api/')) return path
  return `/api${path.startsWith('/') ? path : `/${path}`}`
}

async function realFetch(url: string, init: RequestInit): Promise<Response> {
  return fetch(url, init)
}

type Fetcher = (url: string, init: RequestInit) => Promise<Response>
let fetcher: Fetcher = realFetch

if (import.meta.env.VITE_MOCK === '1') {
  const mod = await import('./mock')
  fetcher = mod.mockFetch
}

/** Testler sahte bir fetch takabilir. */
export function setFetcher(f: Fetcher | null): void {
  fetcher = f ?? realFetch
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Accept', 'application/json')
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let res: Response
  try {
    res = await fetcher(withApiPrefix(path), { ...init, headers })
  } catch {
    throw new ApiError(0, tr.common.errorNetwork)
  }

  if (res.status === 401) {
    onUnauthorized()
    throw new ApiError(401, tr.common.sessionExpired)
  }

  const text = await res.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const detail =
      data && typeof data === 'object' && typeof (data as { detail?: unknown }).detail === 'string'
        ? (data as { detail: string }).detail
        : tr.common.errorUnknown
    throw new ApiError(res.status, detail)
  }
  return data as T
}

/** JSON gövdeli POST/PATCH için kısa yol. */
export function json(method: 'POST' | 'PATCH', body?: unknown): RequestInit {
  return { method, body: body === undefined ? undefined : JSON.stringify(body) }
}
