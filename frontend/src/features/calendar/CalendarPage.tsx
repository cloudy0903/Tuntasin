import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Plus,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { fetchCategories } from '@/features/categories/categoriesApi'
import { fetchProjects } from '@/features/projects/projectsApi'
import { TaskDetailDrawer } from '@/features/tasks/TaskDetailDrawer'
import { TaskFormModal } from '@/features/tasks/TaskFormModal'
import { cn } from '@/lib/utils'
import type { Task } from '@/types/work'
import { fetchCalendarEvents, type CalendarEventItem } from './calendarApi'
import {
  formatEventTimeLabel,
  formatFullDateLabel,
  formatMonthYear,
  getCalendarFetchRange,
  getMonthCalendarDays,
  getTodayDateKey,
  groupEventsByDate,
  WEEKDAY_LABELS,
} from './calendarUtils'

export function CalendarPage() {
  const navigate = useNavigate()
  const todayDate = useMemo(() => new Date(), [])
  const todayKey = useMemo(() => getTodayDateKey(todayDate), [todayDate])

  const [viewDate, setViewDate] = useState<{ year: number; month: number }>(() => ({
    year: todayDate.getFullYear(),
    month: todayDate.getMonth(),
  }))
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey)

  const [categoryId, setCategoryId] = useState('')
  const [projectId, setProjectId] = useState('')

  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [defaultDueDate, setDefaultDueDate] = useState('')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null)

  const calendarDays = useMemo(
    () => getMonthCalendarDays(viewDate.year, viewDate.month, todayDate),
    [viewDate.year, viewDate.month, todayDate]
  )

  const fetchRange = useMemo(
    () => getCalendarFetchRange(viewDate.year, viewDate.month),
    [viewDate.year, viewDate.month]
  )

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', false],
    queryFn: () => fetchCategories(false),
  })

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => fetchProjects(),
  })

  const { data: calRes, isLoading: isLoadingEvents } = useQuery({
    queryKey: ['calendar', fetchRange.start, fetchRange.end, categoryId, projectId],
    queryFn: () =>
      fetchCalendarEvents({
        start: fetchRange.start,
        end: fetchRange.end,
        category_id: categoryId ? Number(categoryId) : undefined,
        project_id: projectId ? Number(projectId) : undefined,
      }),
  })

  const eventsByDate = useMemo(
    () => groupEventsByDate(calRes?.events ?? []),
    [calRes?.events]
  )

  const selectedDayEvents = useMemo(
    () => eventsByDate[selectedDateKey] ?? [],
    [eventsByDate, selectedDateKey]
  )

  const currentMonthEventCount = useMemo(() => {
    const prefix = `${viewDate.year}-${String(viewDate.month + 1).padStart(2, '0')}-`
    const uniqueIds = new Set<string>()
    for (const [dateKey, list] of Object.entries(eventsByDate)) {
      if (dateKey.startsWith(prefix)) {
        for (const item of list) uniqueIds.add(item.id)
      }
    }
    return uniqueIds.size
  }, [eventsByDate, viewDate.year, viewDate.month])

  function handlePrevMonth() {
    setViewDate((prev) => {
      if (prev.month === 0) {
        return { year: prev.year - 1, month: 11 }
      }
      return { year: prev.year, month: prev.month - 1 }
    })
  }

  function handleNextMonth() {
    setViewDate((prev) => {
      if (prev.month === 11) {
        return { year: prev.year + 1, month: 0 }
      }
      return { year: prev.year, month: prev.month + 1 }
    })
  }

  function handleToday() {
    const now = new Date()
    setViewDate({ year: now.getFullYear(), month: now.getMonth() })
    setSelectedDateKey(getTodayDateKey(now))
  }

  function handleSelectDay(day: { dateKey: string; year: number; month: number; isCurrentMonth: boolean }) {
    setSelectedDateKey(day.dateKey)
    if (!day.isCurrentMonth) {
      setViewDate({ year: day.year, month: day.month })
    }
  }

  function openQuickCreateForDate(dateKey?: string) {
    setEditingTask(null)
    setDefaultDueDate(dateKey ? `${dateKey}T09:00` : '')
    setQuickCreateOpen(true)
  }

  function handleEventClick(item: CalendarEventItem) {
    if (item.entity_type === 'task') {
      setSelectedTaskId(item.entity_id)
    } else if (item.entity_type === 'milestone') {
      const pId = item.extendedProps.project_id as number | undefined
      if (pId) navigate(`/projects/${pId}`)
    } else if (item.entity_type === 'reminder') {
      navigate('/notifications')
    }
  }

  const selectClass =
    'h-9.5 rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:border-brand'

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Kalender & Jadwal</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Pantau deadline tugas, milestone proyek, dan pengingat pada setiap tanggal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter kategori kalender"
            className={selectClass}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter proyek kalender"
            className={selectClass}
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">Semua Proyek</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <Button size="sm" onClick={() => openQuickCreateForDate(selectedDateKey)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Tugas
          </Button>
        </div>
      </div>

      {/* Calendar Grid + Selected Date Detail Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main Monthly Calendar Card */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                <CalendarIcon className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold tracking-tight text-ink">
                  {formatMonthYear(viewDate.year, viewDate.month)}
                </CardTitle>
                <p className="text-xs text-ink-muted">
                  {isLoadingEvents
                    ? 'Memuat jadwal...'
                    : `${currentMonthEventCount} agenda pada bulan ini`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleToday}>
                Hari Ini
              </Button>
              <div className="inline-flex items-center rounded-lg border border-line bg-surface p-0.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Bulan sebelumnya"
                  title="Bulan sebelumnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-surface-elevated hover:text-ink cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  title="Bulan berikutnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-surface-elevated hover:text-ink cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-3 sm:p-4">
            {/* Weekday Headers (Minggu -> Sabtu) */}
            <div className="grid grid-cols-7 border-b border-line pb-2 text-center" role="row">
              {WEEKDAY_LABELS.map((day) => (
                <div
                  key={day.short}
                  role="columnheader"
                  className={cn(
                    'py-1 text-xs font-semibold tracking-wide uppercase',
                    day.isWeekend ? 'text-brand/80' : 'text-ink-muted'
                  )}
                >
                  <span className="sm:hidden">{day.short}</span>
                  <span className="hidden sm:inline">{day.full}</span>
                </div>
              ))}
            </div>

            {/* Date Cells Grid (6 weeks x 7 days) */}
            <div
              className="mt-2 grid grid-cols-7 gap-1 sm:gap-1.5"
              role="grid"
              aria-label={`Kalender ${formatMonthYear(viewDate.year, viewDate.month)}`}
            >
              {calendarDays.map((cell) => {
                const dayEvents = eventsByDate[cell.dateKey] ?? []
                const isSelected = cell.dateKey === selectedDateKey
                const hasEvents = dayEvents.length > 0

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    data-date={cell.dateKey}
                    data-current-month={cell.isCurrentMonth ? 'true' : 'false'}
                    data-today={cell.isToday ? 'true' : 'false'}
                    aria-pressed={isSelected}
                    aria-label={`${formatFullDateLabel(cell.dateKey)}${
                      hasEvents ? `, ${dayEvents.length} agenda` : ''
                    }`}
                    onClick={() => handleSelectDay(cell)}
                    className={cn(
                      'group relative flex min-h-[64px] flex-col items-start rounded-xl border p-1.5 text-left transition-all cursor-pointer sm:min-h-[96px] sm:p-2',
                      cell.isCurrentMonth
                        ? 'border-line bg-surface hover:border-line-strong hover:bg-surface-elevated/60'
                        : 'border-transparent bg-canvas/60 text-ink-muted/60 hover:border-line hover:bg-surface-elevated/40',
                      cell.isToday && !isSelected && 'border-brand/50 bg-brand-soft/25',
                      isSelected && 'border-brand bg-brand-soft/45 ring-2 ring-brand/40'
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums sm:h-7 sm:w-7 sm:text-xs',
                          cell.isToday
                            ? 'bg-brand text-white shadow-xs'
                            : cell.isCurrentMonth
                              ? isSelected
                                ? 'text-brand-strong'
                                : cell.isWeekend
                                  ? 'text-ink-secondary'
                                  : 'text-ink'
                              : 'text-ink-muted/60'
                        )}
                      >
                        {cell.dayNumber}
                      </span>

                      {hasEvents && (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                            cell.isCurrentMonth
                              ? 'bg-brand-soft text-brand-strong'
                              : 'bg-surface-elevated text-ink-muted'
                          )}
                        >
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    {/* Desktop: preview judul event (maks 2) */}
                    {hasEvents && (
                      <div className="mt-1.5 hidden w-full space-y-1 sm:block">
                        {dayEvents.slice(0, 2).map((evt) => (
                          <div
                            key={evt.id}
                            className="flex items-center gap-1.5 truncate rounded-md bg-surface-elevated/90 px-1.5 py-0.5 text-[11px] font-medium text-ink"
                          >
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: evt.color }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{evt.title}</span>
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <p className="px-1 text-[10px] font-medium text-ink-muted">
                            +{dayEvents.length - 2} lainnya
                          </p>
                        )}
                      </div>
                    )}

                    {/* Mobile: titik indikator warna */}
                    {hasEvents && (
                      <div className="mt-auto flex flex-wrap items-center gap-1 pt-1 sm:hidden">
                        {dayEvents.slice(0, 3).map((evt) => (
                          <span
                            key={evt.id}
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: evt.color }}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
                Hari Ini / Tugas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
                Terlambat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden="true" />
                Milestone Proyek
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-warning" aria-hidden="true" />
                Pengingat
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Selected Day Agenda Panel */}
        <Card className="flex flex-col lg:col-span-4">
          <CardHeader className="border-b border-line pb-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                    Agenda Tanggal
                  </span>
                  {selectedDateKey === todayKey && <Badge variant="brand">Hari Ini</Badge>}
                </div>
                <CardTitle className="mt-1 text-base font-bold text-ink">
                  {formatFullDateLabel(selectedDateKey)}
                </CardTitle>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openQuickCreateForDate(selectedDateKey)}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tugas
              </Button>
            </div>
          </CardHeader>

          <CardContent className="flex-1 p-4">
            {selectedDayEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-canvas/50 px-4 py-10 text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-surface-elevated text-ink-muted">
                  <CalendarIcon className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-ink">Belum ada jadwal</p>
                <p className="mt-1 text-xs text-ink-muted">
                  Tidak ada tugas, milestone, atau pengingat pada tanggal ini.
                </p>
                <Button
                  size="sm"
                  className="mt-4"
                  onClick={() => openQuickCreateForDate(selectedDateKey)}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Tambah Tugas di Tanggal Ini
                </Button>
              </div>
            ) : (
              <ul className="space-y-2.5" aria-label="Daftar agenda tanggal terpilih">
                {selectedDayEvents.map((item) => {
                  const status = item.extendedProps.status as string | undefined
                  const isOverdue = Boolean(item.extendedProps.is_overdue)
                  const categoryName = item.extendedProps.category_name as string | undefined
                  const projectName = item.extendedProps.project_name as string | undefined

                  const EntityIcon =
                    item.entity_type === 'milestone'
                      ? Flag
                      : item.entity_type === 'reminder'
                        ? Bell
                        : CheckCircle2

                  const entityLabel =
                    item.entity_type === 'milestone'
                      ? 'Milestone'
                      : item.entity_type === 'reminder'
                        ? 'Pengingat'
                        : 'Tugas'

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleEventClick(item)}
                        className="flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:border-line-strong hover:bg-surface-elevated/60 cursor-pointer"
                      >
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                              <EntityIcon className="h-3 w-3" aria-hidden="true" />
                              {entityLabel}
                            </span>
                            <span className="text-ink-muted">•</span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted tabular-nums">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {formatEventTimeLabel(item.start, item.allDay)}
                            </span>
                            {isOverdue && <Badge variant="danger">Terlambat</Badge>}
                            {status === 'completed' && <Badge variant="success">Selesai</Badge>}
                          </div>

                          <p
                            className={cn(
                              'mt-1 text-sm font-semibold text-ink',
                              status === 'completed' && 'line-through opacity-70'
                            )}
                          >
                            {item.title}
                          </p>

                          {(categoryName || projectName) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-secondary">
                              {categoryName && (
                                <span className="rounded-md bg-surface-elevated px-1.5 py-0.5">
                                  {categoryName}
                                </span>
                              )}
                              {projectName && (
                                <span className="rounded-md bg-brand-soft/60 px-1.5 py-0.5 text-brand-strong">
                                  {projectName}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <TaskFormModal
        open={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        task={editingTask}
        categories={categories}
        projects={projects}
        defaultDueDate={defaultDueDate}
      />

      <TaskDetailDrawer
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
        onEdit={(task) => {
          setEditingTask(task)
          setQuickCreateOpen(true)
        }}
      />
    </div>
  )
}
