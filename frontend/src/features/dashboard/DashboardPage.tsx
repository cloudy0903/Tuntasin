import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FolderKanban,
  Lightbulb,
  ListTodo,
  Plus,
  Target,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { useAuth } from '@/features/auth/AuthContext'
import { fetchDashboard } from './dashboardApi'

export function DashboardPage() {
  const { user, settings } = useAuth()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboard,
  })

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: settings?.timezone ?? 'Asia/Makassar',
  }).format(new Date())

  const statCards = [
    {
      label: 'Tugas Aktif',
      value: data?.stats.active_tasks ?? 0,
      icon: ListTodo,
      accent: 'text-brand',
      to: '/tasks',
    },
    {
      label: 'Hari Ini',
      value: data?.stats.today_tasks ?? 0,
      icon: Clock,
      accent: 'text-brand',
      to: '/tasks',
    },
    {
      label: 'Selesai',
      value: data?.stats.completed_tasks ?? 0,
      icon: CheckCircle2,
      accent: 'text-success',
      to: '/tasks',
    },
    {
      label: 'Terlambat',
      value: data?.stats.overdue_tasks ?? 0,
      icon: AlertTriangle,
      accent: 'text-danger',
      to: '/tasks',
    },
    {
      label: 'Proyek Aktif',
      value: data?.stats.active_projects ?? 0,
      icon: FolderKanban,
      accent: 'text-brand',
      to: '/projects',
    },
    {
      label: 'Deadline 7 Hari',
      value: data?.stats.upcoming_deadlines ?? 0,
      icon: CalendarClock,
      accent: 'text-warning',
      to: '/calendar',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Welcome & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-ink-muted">{todayFormatted}</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-ink">
            Halo, {user?.name ?? 'Pemilik Tuntasin'}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Pantau prioritas harian, deadline terdekat, dan progres proyek Anda di satu tempat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => navigate('/tasks')}>
            <Plus className="h-3.5 w-3.5" />
            Tambah Tugas
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/projects')}>
            <FolderKanban className="h-3.5 w-3.5" />
            Proyek
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/ideas')}>
            <Lightbulb className="h-3.5 w-3.5" />
            Catat Ide
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/goals')}>
            <Target className="h-3.5 w-3.5" />
            Target
          </Button>
        </div>
      </div>

      {/* 6 Statistics Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.label} to={stat.to}>
              <Card className="h-full transition-colors hover:border-brand/40">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">{stat.label}</span>
                    <Icon className={`h-4 w-4 ${stat.accent}`} aria-hidden="true" />
                  </div>
                  <p className="mt-2.5 text-2xl font-bold tracking-tight text-ink tabular-nums">
                    {isLoading ? '—' : stat.value}
                  </p>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Main Bento Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Productivity Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Productivity Overview (7 Hari Terakhir)</CardTitle>
            <CardDescription>Perbandingan tugas baru vs tugas yang diselesaikan.</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.productivity ?? []} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="created" name="Dibuat" fill="var(--brand-lavender)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Selesai" fill="var(--brand-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* My Priorities */}
        <Card>
          <CardHeader>
            <CardTitle>My Priorities</CardTitle>
            <CardDescription>Tugas dengan prioritas Urgent & High.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(data?.priorities ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">
                Tidak ada tugas prioritas tinggi yang tertunda.
              </p>
            ) : (
              (data?.priorities ?? []).map((task) => (
                <Link
                  key={task.id}
                  to="/tasks"
                  className="flex items-center justify-between gap-2 rounded-lg border border-line p-2.5 transition-colors hover:border-line-strong"
                >
                  <span className="truncate text-xs font-medium text-ink">{task.title}</span>
                  <Badge variant={task.priority === 'urgent' ? 'danger' : 'warning'}>
                    {task.priority}
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Today's Tasks, Active Projects, Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Tasks</CardTitle>
            <CardDescription>Pekerjaan dengan jadwal hari ini.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data?.today_tasks ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">
                Belum ada tugas dengan deadline hari ini.
              </p>
            ) : (
              (data?.today_tasks ?? []).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-xs"
                >
                  <span className={t.status === 'completed' ? 'line-through text-ink-muted truncate' : 'text-ink truncate'}>
                    {t.title}
                  </span>
                  <Badge variant={t.status === 'completed' ? 'success' : 'default'}>
                    {t.status === 'completed' ? 'Selesai' : t.priority}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Projects</CardTitle>
            <CardDescription>Progres proyek yang sedang berjalan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {(data?.active_projects ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">Belum ada proyek aktif.</p>
            ) : (
              (data?.active_projects ?? []).map((p) => (
                <Link key={p.id} to={`/projects/${p.id}`} className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-ink">{p.name}</span>
                    <span className="font-semibold text-brand tabular-nums">{p.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
            <CardDescription>Catatan aktivitas terakhir di workspace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(data?.recent_activities ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">Belum ada aktivitas tercatat.</p>
            ) : (
              (data?.recent_activities ?? []).slice(0, 6).map((act) => (
                <div key={act.id} className="border-l-2 border-brand/40 pl-3 text-xs">
                  <p className="font-medium text-ink">{act.summary}</p>
                  <p className="text-[11px] text-ink-muted tabular-nums">
                    {new Date(act.created_at).toLocaleString('id-ID')}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
