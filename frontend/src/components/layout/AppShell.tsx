import {
  CheckSquare,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useTheme } from '@/app/ThemeProvider'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/features/auth/AuthContext'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { GlobalSearchModal } from '@/features/search/GlobalSearchModal'
import { updateSettings } from '@/features/settings/settingsApi'
import { cn } from '@/lib/utils'
import { NAV_GROUPS } from './navConfig'

export function AppShell() {
  const { user, logout, setSettings } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()
  const navigate = useNavigate()

  function handleToggleTheme() {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    void updateSettings({ theme: nextTheme })
      .then((res) => {
        setSettings(res.settings)
      })
      .catch(() => {
        // Preferensi lokal tetap aktif di localStorage meski sinkronisasi server gagal
      })
  }

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    function handleShortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  async function handleLogout() {
    try {
      await logout()
      toast.success('Anda telah keluar dari Tuntasin.')
      navigate('/login', { replace: true })
    } catch {
      toast.error('Gagal logout. Coba lagi.')
    }
  }

  const initials = (user?.name ?? 'T')
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  function renderNavContent(isCompact: boolean) {
    return (
      <div className="flex h-full flex-col">
        <div
          className={cn(
            'flex h-15 items-center border-b border-line px-4',
            isCompact ? 'justify-center' : 'justify-between'
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
              <CheckSquare className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
            </div>
            {!isCompact && (
              <span className="truncate text-base font-bold tracking-tight text-ink">Tuntasin</span>
            )}
          </div>

          {!isCompact && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="hidden rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink lg:inline-flex cursor-pointer"
              aria-label="Ciutkan sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Navigasi utama">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isCompact && (
                <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    title={isCompact ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        isCompact && 'justify-center px-2',
                        isActive
                          ? 'bg-brand-soft text-brand-strong'
                          : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          {isCompact ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex w-full items-center justify-center rounded-lg p-2 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
              aria-label="Perluas sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-elevated px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">{user?.name}</p>
                  <p className="truncate text-[11px] text-ink-muted">{user?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md p-1.5 text-ink-muted hover:bg-surface hover:text-danger cursor-pointer"
                aria-label="Keluar"
                title="Keluar"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-line bg-surface transition-[width] duration-200 lg:block',
          collapsed ? 'w-[68px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-line bg-surface shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3.5 right-3 rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink"
              aria-label="Tutup menu"
            >
              <X className="h-4 w-4" />
            </button>
            {renderNavContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-sm lg:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-ink-secondary hover:bg-surface-elevated hover:text-ink lg:hidden cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-48 items-center justify-between rounded-lg border border-line bg-surface-elevated px-3 text-xs text-ink-muted transition-colors hover:border-line-strong hover:text-ink sm:w-64 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                Cari tugas, proyek, ide...
              </span>
              <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => navigate('/tasks?new=1')}
              className="hidden sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Tugas
            </Button>

            <NotificationBell />

            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              title={resolvedTheme === 'dark' ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}
