import { Bell, Globe, Moon, Palette, Save, Sun } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useTheme, type ThemeMode } from '@/app/ThemeProvider'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Label } from '@/components/ui/Label'
import { useAuth } from '@/features/auth/AuthContext'
import { ApiError } from '@/lib/api'
import type { UserSettings } from '@/types/auth'
import { updateSettings } from './settingsApi'

const TIMEZONES = [
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA, UTC+8)' },
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB, UTC+7)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT, UTC+9)' },
  { value: 'UTC', label: 'UTC' },
]

export function SettingsPage() {
  const { settings, setSettings } = useAuth()
  const { theme: activeTheme, setTheme: applyGlobalTheme } = useTheme()

  const [language, setLanguage] = useState<UserSettings['language']>(settings?.language ?? 'id')
  const [timezone, setTimezone] = useState(settings?.timezone ?? 'Asia/Makassar')
  const [dateFormat, setDateFormat] = useState<UserSettings['date_format']>(
    settings?.date_format ?? 'DD/MM/YYYY'
  )
  const [timeFormat, setTimeFormat] = useState<UserSettings['time_format']>(
    settings?.time_format ?? '24h'
  )
  const [theme, setTheme] = useState<ThemeMode>(activeTheme)

  useEffect(() => {
    setTheme(activeTheme)
  }, [activeTheme])
  const [notifInApp, setNotifInApp] = useState(settings?.notification_preferences?.in_app ?? true)
  const [notifDeadline, setNotifDeadline] = useState(
    settings?.notification_preferences?.upcoming_deadline ?? true
  )
  const [notifOverdue, setNotifOverdue] = useState(
    settings?.notification_preferences?.overdue_task ?? true
  )
  const [notifMilestone, setNotifMilestone] = useState(
    settings?.notification_preferences?.project_milestone ?? true
  )
  const [leadMinutes, setLeadMinutes] = useState(settings?.reminder_defaults?.lead_minutes ?? 30)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    try {
      const res = await updateSettings({
        language,
        timezone,
        date_format: dateFormat,
        time_format: timeFormat,
        theme,
        notification_preferences: {
          in_app: notifInApp,
          upcoming_deadline: notifDeadline,
          overdue_task: notifOverdue,
          project_milestone: notifMilestone,
        },
        reminder_defaults: {
          lead_minutes: Number(leadMinutes),
          default_channel: 'in_app',
        },
      })
      setSettings(res.settings)
      toast.success(res.message)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menyimpan pengaturan.')
    } finally {
      setIsSaving(false)
    }
  }

  const selectClass =
    'flex h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:border-brand'

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Settings</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Sesuaikan tampilan, zona waktu, format tanggal, dan preferensi pengingat.
          </p>
        </div>
        <Button type="submit" isLoading={isSaving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          Simpan Perubahan
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-brand" aria-hidden="true" />
            <CardTitle>Tampilan</CardTitle>
          </div>
          <CardDescription>Pilih tema warna antarmuka Tuntasin.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  value: 'light',
                  label: 'Terang (Light)',
                  description: 'Tampilan terang yang bersih dan nyaman.',
                  icon: Sun,
                },
                {
                  value: 'dark',
                  label: 'Gelap (Dark)',
                  description: 'Tampilan gelap yang nyaman di mata.',
                  icon: Moon,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-label={opt.label}
                  onClick={() => {
                    setTheme(opt.value)
                    applyGlobalTheme(opt.value)
                  }}
                  aria-pressed={theme === opt.value}
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                    theme === opt.value
                      ? 'border-brand bg-brand-soft text-brand-strong'
                      : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="mt-0.5 text-xs opacity-80">{opt.description}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-brand" aria-hidden="true" />
            <CardTitle>Bahasa & Zona Waktu</CardTitle>
          </div>
          <CardDescription>
            Semua jadwal, kalender, dan pengingat mengikuti zona waktu pilihan Anda.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="settings-language">Bahasa</Label>
            <select
              id="settings-language"
              className={selectClass}
              value={language}
              onChange={(e) => setLanguage(e.target.value as UserSettings['language'])}
            >
              <option value="id">Bahasa Indonesia</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-timezone">Zona Waktu</Label>
            <select
              id="settings-timezone"
              className={selectClass}
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-date-format">Format Tanggal</Label>
            <select
              id="settings-date-format"
              className={selectClass}
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value as UserSettings['date_format'])}
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY (09/12/2026)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-09)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (12/09/2026)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-time-format">Format Waktu</Label>
            <select
              id="settings-time-format"
              className={selectClass}
              value={timeFormat}
              onChange={(e) => setTimeFormat(e.target.value as UserSettings['time_format'])}
            >
              <option value="24h">24 Jam (14:30)</option>
              <option value="12h">12 Jam (02:30 PM)</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand" aria-hidden="true" />
            <CardTitle>Notifikasi & Pengingat</CardTitle>
          </div>
          <CardDescription>Atur jenis pemberitahuan in-app dan jeda default pengingat.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2.5">
            {[
              { label: 'Notifikasi In-App aktif', checked: notifInApp, onChange: setNotifInApp },
              {
                label: 'Peringatan deadline mendatang',
                checked: notifDeadline,
                onChange: setNotifDeadline,
              },
              { label: 'Peringatan tugas terlambat (overdue)', checked: notifOverdue, onChange: setNotifOverdue },
              {
                label: 'Pengingat milestone proyek',
                checked: notifMilestone,
                onChange: setNotifMilestone,
              },
            ].map((item) => (
              <label key={item.label} className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line px-3.5 py-2.5 text-sm text-ink">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand/30"
                />
              </label>
            ))}
          </div>

          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="settings-lead-minutes">Default Pengingat Sebelum Jadwal</Label>
            <select
              id="settings-lead-minutes"
              className={selectClass}
              value={leadMinutes}
              onChange={(e) => setLeadMinutes(Number(e.target.value))}
            >
              <option value={15}>15 menit sebelumnya</option>
              <option value={30}>30 menit sebelumnya</option>
              <option value={60}>1 jam sebelumnya</option>
              <option value={1440}>1 hari sebelumnya</option>
            </select>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
