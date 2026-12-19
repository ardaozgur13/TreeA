import { MotionConfig } from 'motion/react'
import { lazy, Suspense, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { LoadingCards } from './components/StateViews'
import { TopBar } from './components/TopBar'
import { Toaster } from './components/ui/sonner'
import { tr } from './copy/tr'
import { CourseProvider, useCourse } from './course'
import { Level } from './pages/Level'
import { Login } from './pages/Login'
import { Motor } from './pages/Motor'
import { Placeholder } from './pages/Placeholder'
import { Placement } from './pages/Placement'
import { Register } from './pages/Register'
import { Shop } from './pages/Shop'
import { Start } from './pages/Start'
import { Tree } from './pages/Tree'
import { getSession } from './session'
import { ThemeProvider } from './theme'

// Öztürk-Codex'in ekranları (features/account) birleşince kendiliğinden bağlanır; o zamana kadar geçici sayfa.
type AccountModule = { ProfilePage: ComponentType; ProgressPage: ComponentType; BadgesPage: ComponentType }
const accountLoaders = import.meta.glob<AccountModule>('./features/account/index.ts')
const loadAccount = accountLoaders['./features/account/index.ts']

function accountPage(name: keyof AccountModule, title: string) {
  if (!loadAccount) return () => <Placeholder title={title} />
  return lazy(() => loadAccount().then((m) => ({ default: m[name] ?? (() => <Placeholder title={title} />) })))
}

const ProgressPage = accountPage('ProgressPage', tr.account.progressTitle)
const BadgesPage = accountPage('BadgesPage', tr.account.badgesTitle)
const ProfilePage = accountPage('ProfilePage', tr.account.profileTitle)

function RequireAuth() {
  if (!getSession()) return <Navigate to="/giris" replace />
  return (
    <CourseProvider>
      <Outlet />
    </CourseProvider>
  )
}

function AppShell() {
  const { state, canViewTrace } = useCourse()
  const s = getSession()
  return (
    <div className="min-h-dvh pb-20 lg:pb-0">
      <TopBar avatar={state?.avatar ?? 'sprout'} name={state?.display_name ?? s?.display_name ?? ''} label={state?.label ?? s?.label} xp={state?.xp ?? 0} canViewTrace={canViewTrace} />
      <div className="mx-auto flex max-w-6xl lg:items-start">
        <BottomNav />
        <main className="min-w-0 flex-1">
          <Suspense fallback={<div className="p-4"><LoadingCards /></div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Routes>
            <Route path="/giris" element={<Login />} />
            <Route path="/kayit" element={<Register />} />
            <Route element={<RequireAuth />}>
              <Route path="/basla" element={<Start />} />
              <Route path="/yerlestirme" element={<Placement />} />
              <Route path="/level" element={<Level />} />
              <Route element={<AppShell />}>
                <Route index element={<Tree />} />
                <Route path="/motor" element={<Motor />} />
                <Route path="/ilerleme" element={<ProgressPage />} />
                <Route path="/rozetler" element={<BadgesPage />} />
                <Route path="/profil" element={<ProfilePage />} />
                <Route path="/magaza" element={<Shop />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </MotionConfig>
    </ThemeProvider>
  )
}
