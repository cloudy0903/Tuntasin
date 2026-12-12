import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Target,
} from 'lucide-react'
import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { fetchCategories } from '@/features/categories/categoriesApi'
import { fetchProjects } from '@/features/projects/projectsApi'
import { buildReportQuery, fetchReportOverview, type ReportFilters } from './reportsApi'

export function ReportsPage() {
  const [filters, setFilters] = useState<ReportFilters>({
    period: 'weekly',
    date_from: '',
    date_to: '',
    category_id: '',
    project_id: '',
    status: 'all',
    priority: 'all',
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(),
  })

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => fetchProjects(),
  })

  const { data: report, isLoading } = useQuery({
    queryKey: ['reports', filters],
    queryFn: () => fetchReportOverview(filters),
  })

  const exportQuery = buildReportQuery(filters)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Reports & Analytics</h1>
          <p className="text-sm text-ink-secondary">
            Pantau produktivitas harian, mingguan, bulanan, progres proyek, target, dan ekspor ke PDF atau Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/reports/export/pdf${exportQuery}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="secondary" size="sm">
              <FileText className="h-4 w-4 text-danger" />
              Export PDF
            </Button>
          </a>
          <a
            href={`/api/reports/export/excel${exportQuery}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="sm">
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
          </a>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          <select
            aria-label="Periode laporan"
            value={filters.period}
            onChange={(e) =>
              setFilters((f) => ({ ...f, period: e.target.value as ReportFilters['period'] }))
            }
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
          >
            <option value="daily">Harian (Daily)</option>
            <option value="weekly">Mingguan (Weekly)</option>
            <option value="monthly">Bulanan (Monthly)</option>
          </select>

          <Input
            type="date"
            aria-label="Tanggal mulai"
            value={filters.date_from}
            onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
          />

          <Input
            type="date"
            aria-label="Tanggal selesai"
            value={filters.date_to}
            onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
          />

          <select
            aria-label="Filter kategori"
            value={filters.category_id}
            onChange={(e) => setFilters((f) => ({ ...f, category_id: e.target.value }))}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter proyek"
            value={filters.project_id}
            onChange={(e) => setFilters((f) => ({ ...f, project_id: e.target.value }))}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
          >
            <option value="">Semua Proyek</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="not_started">Belum Dimulai</option>
            <option value="in_progress">Berjalan</option>
            <option value="waiting">Menunggu</option>
            <option value="completed">Selesai</option>
          </select>

          <select
            aria-label="Filter prioritas"
            value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
          >
            <option value="all">Semua Prioritas</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </Card>

      {isLoading || !report ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">Tingkat Penyelesaian</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-ink">{report.summary.completion_rate}%</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {report.summary.completed_tasks} dari {report.summary.total_tasks} tugas selesai
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">Tugas Overdue</span>
                <AlertTriangle className="h-4 w-4 text-danger" />
              </div>
              <p className="mt-2 text-2xl font-bold text-ink">{report.summary.overdue_tasks}</p>
              <p className="mt-0.5 text-xs text-ink-muted">Perlu segera ditindaklanjuti</p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">Proyek Aktif</span>
                <FolderKanban className="h-4 w-4 text-brand" />
              </div>
              <p className="mt-2 text-2xl font-bold text-ink">{report.summary.active_projects}</p>
              <p className="mt-0.5 text-xs text-ink-muted">Sesuai filter aktif</p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">Rata-rata Target</span>
                <Target className="h-4 w-4 text-brand" />
              </div>
              <p className="mt-2 text-2xl font-bold text-ink">{report.summary.avg_goal_progress}%</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {report.summary.completed_goals}/{report.summary.total_goals} target tercapai
              </p>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink">Tren Produktivitas</h2>
                  <p className="text-xs text-ink-secondary">
                    Perbandingan tugas dibuat vs selesai ({report.filters.date_from} — {report.filters.date_to})
                  </p>
                </div>
                <BarChart3 className="h-4 w-4 text-brand" />
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.productivity_series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="created" name="Dibuat" fill="#A78BFA" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Selesai" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Distribusi Kategori</h2>
              <p className="mt-0.5 text-xs text-ink-secondary">Jumlah tugas per kategori</p>
              <div className="mt-4 space-y-3">
                {report.category_distribution.length === 0 ? (
                  <p className="py-8 text-center text-xs text-ink-muted">Belum ada data kategori.</p>
                ) : (
                  report.category_distribution.map((item) => {
                    const pct = report.summary.total_tasks
                      ? Math.round((item.total / report.summary.total_tasks) * 100)
                      : 0
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink">{item.name}</span>
                          <span className="text-ink-secondary">
                            {item.completed}/{item.total} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </Card>
          </div>

          {/* Project Progress & Goal Achievement */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Progres Proyek</h2>
              <div className="mt-4 space-y-3">
                {report.project_progress.length === 0 ? (
                  <p className="py-6 text-center text-xs text-ink-muted">Tidak ada proyek aktif.</p>
                ) : (
                  report.project_progress.map((proj) => (
                    <div key={proj.id} className="space-y-1.5 rounded-lg border border-line p-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-ink">{proj.name}</span>
                        <span className="text-xs font-semibold text-brand-strong">{proj.progress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${proj.progress}%` }} />
                      </div>
                      <p className="text-[11px] text-ink-muted">
                        {proj.completed_tasks_count}/{proj.active_tasks_count} tugas selesai
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Pencapaian Target (Goals)</h2>
              <div className="mt-4 space-y-3">
                {report.goal_achievement.length === 0 ? (
                  <p className="py-6 text-center text-xs text-ink-muted">Belum ada target aktif.</p>
                ) : (
                  report.goal_achievement.map((goal) => (
                    <div key={goal.id} className="space-y-1.5 rounded-lg border border-line p-3">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-semibold text-ink">{goal.title}</span>
                        <Badge variant={goal.status === 'completed' ? 'success' : 'brand'}>
                          {goal.progress}%
                        </Badge>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${goal.progress}%` }} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Overdue table */}
          {report.overdue_tasks.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">Daftar Tugas Overdue</h2>
                <Download className="h-4 w-4 text-ink-muted" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="py-2 pr-3 font-semibold">Tugas</th>
                      <th className="py-2 pr-3 font-semibold">Prioritas</th>
                      <th className="py-2 pr-3 font-semibold">Kategori</th>
                      <th className="py-2 font-semibold">Deadline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {report.overdue_tasks.map((t) => (
                      <tr key={t.id}>
                        <td className="py-2 pr-3 font-medium text-ink">{t.title}</td>
                        <td className="py-2 pr-3 uppercase">{t.priority}</td>
                        <td className="py-2 pr-3 text-ink-secondary">{t.category ?? '-'}</td>
                        <td className="py-2 text-danger">{t.due_date ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
