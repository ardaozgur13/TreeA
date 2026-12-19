// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes, useNavigationType } from "react-router-dom"
import type { ReactNode } from "react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { api } from "@/api"
import { tr } from "@/copy/tr"
import { CourseProvider } from "@/course"
import { ThemeProvider } from "@/theme"
import type { ProfileResponse } from "@/types"
import { BadgesPage, ProfilePage, ProgressPage } from "./index"

vi.mock("@/api", async original => ({ ...await original<typeof import("@/api")>(), api: vi.fn() }))
const request = vi.mocked(api)
const t = tr.account
const empty: ProfileResponse = {
  display_name: "Deniz", avatar: "sprout", can_view_trace: false,
  goal: null, step_count: null, concepts: [],
  stats: { levels_done: 0, answered: 0, correct: 0, seconds: 0,
    xp: 0, streak_days: 0, concepts_seen: 0, concepts_total: 0 },
  badges: Array.from({ length: 12 }, (_, i) => ({
    key: String(i), name: String(i), earned: false, condition: t.completed, progress: 0, target: 3,
  })),
}

beforeEach(() => { request.mockReset().mockResolvedValue(empty) })
afterEach(cleanup)

const shell = ({ children }: { children: ReactNode }) =>
  <ThemeProvider><CourseProvider>{children}</CourseProvider></ThemeProvider>

function show(Page = ProfilePage) {
  return render(<MemoryRouter><Page /></MemoryRouter>, { wrapper: shell })
}

it("boş hesapta üç ekranı açar ve öğrenciye motor bağlantısı vermez", async () => {
  const profile = show()
  await screen.findByText(t.noGoal)
  expect(document.querySelector('a[href="/motor"]')).toBeNull()
  profile.unmount()
  const progress = show(ProgressPage)
  await screen.findByText(t.empty)
  progress.unmount()
  show(BadgesPage)
  const badges = await screen.findAllByRole("button", { name: new RegExp(t.ratio(0, 3)) })
  expect(badges).toHaveLength(12)
  expect(screen.getByText(t.tokens(0))).toBeTruthy()
  fireEvent.click(badges[0])
  const dialog = await screen.findByRole("dialog")
  expect(dialog.textContent).toMatch(/Kazanınca \d+ token/)
})

it("yükleme hatasından sonra yeniden dener", async () => {
  request.mockRejectedValueOnce(new Error())
  show()
  expect(screen.getByRole("status")).toBeTruthy()
  fireEvent.click(await screen.findByText(tr.common.retry))
  await screen.findByText(empty.display_name)
  expect(request).toHaveBeenCalledTimes(2)
})

it("seriyi yalnız ilerlemede, motoru yetkili profilde gösterir", async () => {
  request.mockResolvedValue({ ...empty, can_view_trace: true, stats: { ...empty.stats, streak_days: 1 } })
  const profile = show()
  expect((await screen.findByRole("link")).getAttribute("href")).toBe("/motor")
  expect(screen.queryByText(t.streak(1))).toBeNull()
  profile.unmount()
  const badges = show(BadgesPage)
  await screen.findByText(t.badges, { selector: "h1" })
  expect(screen.queryByText(t.streak(1))).toBeNull()
  badges.unmount()
  show(ProgressPage)
  await screen.findByText(t.streak(1))
})

async function startEdit(name: string) {
  show()
  fireEvent.click(await screen.findByText(t.edit))
  fireEvent.change(screen.getByLabelText(t.name), { target: { value: name } })
  return screen.getByText(t.save)
}

it("çift tıklamada tek PATCH ile ad ve simgeyi kaydeder", async () => {
  const save = await startEdit("  Çağla   Şen ")
  fireEvent.click(screen.getByLabelText(t.avatars.bird))
  const changes = { display_name: "Çağla Şen", avatar: "bird" }
  request.mockResolvedValueOnce({ ...empty, ...changes })
  fireEvent.click(save)
  fireEvent.click(save)
  expect(save.hasAttribute("disabled")).toBe(true)
  await screen.findByText(t.saved)
  expect(request).toHaveBeenCalledTimes(2)
  expect(request).toHaveBeenLastCalledWith("/api/me", expect.objectContaining({
    method: "PATCH", body: JSON.stringify(changes),
  }))
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(changes.display_name)
})

it.each([" ", " A ", "a".repeat(25), "<ad>", "A\u202eB"])("geçersiz adı engeller: %s", async name => {
  fireEvent.click(await startEdit(name))
  expect(screen.getByRole("alert").textContent).toBe(t.invalid)
  expect(request).toHaveBeenCalledTimes(1)
})

it("kayıt hatasında formu açık tutar", async () => {
  const save = await startEdit("Ekin")
  request.mockRejectedValueOnce(new Error())
  fireEvent.click(save)
  await screen.findByText(t.saveError)
  expect(save.hasAttribute("disabled")).toBe(false)
})

it("tema ve simge klavyeyle seçilir", async () => {
  const user = userEvent.setup()
  show()
  const first = await screen.findByRole("radio", { name: t.system })
  first.focus()
  await user.keyboard("{ArrowRight}")
  expect(screen.getByRole("radio", { name: t.light, checked: true })).toBeTruthy()
  await user.click(screen.getByText(t.edit))
  screen.getByRole("radio", { name: t.avatars.sprout }).focus()
  await user.keyboard("{ArrowRight}")
  expect(screen.getByRole("radio", { name: t.avatars["tree-pine"], checked: true })).toBeTruthy()
})

it("çıkışta oturumu temizleyip geçmiş kaydını değiştirir", async () => {
  function Login() {
    return <output>{useNavigationType()}</output>
  }
  sessionStorage.setItem("test", "1")
  render(<MemoryRouter initialEntries={["/profil"]}>
    <Routes>
      <Route path="/profil" element={<ProfilePage />} />
      <Route path="/giris" element={<Login />} />
    </Routes>
  </MemoryRouter>, { wrapper: shell })
  fireEvent.click(await screen.findByText(t.logout))
  await screen.findByText("REPLACE")
  expect(sessionStorage.length).toBe(0)
})

it("kaynaklarda sabit renk kodu yok", () => {
  const files = import.meta.glob<string>(["./**/*.{ts,tsx}", "!./**/*.test.tsx"], {
    query: "?raw", import: "default", eager: true,
  })
  expect(Object.keys(files).length).toBeGreaterThan(0)
  for (const source of Object.values(files)) {
    expect(source).not.toMatch(/#[\da-f]{3,8}\b|(?:rgb|hsl)a?\(/i)
  }
})
