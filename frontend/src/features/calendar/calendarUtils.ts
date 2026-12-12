import type { CalendarEventItem } from './calendarApi'

export const WEEKDAY_LABELS = [
  { short: 'Min', full: 'Minggu', isWeekend: true },
  { short: 'Sen', full: 'Senin', isWeekend: false },
  { short: 'Sel', full: 'Selasa', isWeekend: false },
  { short: 'Rab', full: 'Rabu', isWeekend: false },
  { short: 'Kam', full: 'Kamis', isWeekend: false },
  { short: 'Jum', full: 'Jumat', isWeekend: false },
  { short: 'Sab', full: 'Sabtu', isWeekend: true },
] as const

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

export interface CalendarDayCell {
  dateKey: string
  dayNumber: number
  year: number
  month: number
  isCurrentMonth: boolean
  isPrevMonth: boolean
  isNextMonth: boolean
  isToday: boolean
  isWeekend: boolean
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`
}

export function getTodayDateKey(referenceDate: Date = new Date()): string {
  return toDateKey(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  )
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

export function getMonthCalendarDays(
  year: number,
  month: number,
  referenceToday: Date = new Date()
): CalendarDayCell[] {
  const todayKey = getTodayDateKey(referenceToday)
  const firstDayOfWeek = new Date(year, month, 1).getDay() // 0 = Minggu .. 6 = Sabtu
  const daysInCurrentMonth = getDaysInMonth(year, month)

  const prevMonthDate = new Date(year, month - 1, 1)
  const prevYear = prevMonthDate.getFullYear()
  const prevMonth = prevMonthDate.getMonth()
  const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth)

  const nextMonthDate = new Date(year, month + 1, 1)
  const nextYear = nextMonthDate.getFullYear()
  const nextMonth = nextMonthDate.getMonth()

  const cells: CalendarDayCell[] = []

  // Tanggal dari bulan sebelumnya agar baris pertama dimulai dari Minggu
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const dayNumber = daysInPrevMonth - i
    const dateKey = toDateKey(prevYear, prevMonth, dayNumber)
    const dayOfWeek = cells.length % 7
    cells.push({
      dateKey,
      dayNumber,
      year: prevYear,
      month: prevMonth,
      isCurrentMonth: false,
      isPrevMonth: true,
      isNextMonth: false,
      isToday: dateKey === todayKey,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    })
  }

  // Tanggal pada bulan aktif
  for (let dayNumber = 1; dayNumber <= daysInCurrentMonth; dayNumber++) {
    const dateKey = toDateKey(year, month, dayNumber)
    const dayOfWeek = cells.length % 7
    cells.push({
      dateKey,
      dayNumber,
      year,
      month,
      isCurrentMonth: true,
      isPrevMonth: false,
      isNextMonth: false,
      isToday: dateKey === todayKey,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    })
  }

  // Selalu lengkapi hingga 42 sel (6 minggu penuh) agar tinggi kalender stabil
  let nextDay = 1
  while (cells.length < 42) {
    const dateKey = toDateKey(nextYear, nextMonth, nextDay)
    const dayOfWeek = cells.length % 7
    cells.push({
      dateKey,
      dayNumber: nextDay,
      year: nextYear,
      month: nextMonth,
      isCurrentMonth: false,
      isPrevMonth: false,
      isNextMonth: true,
      isToday: dateKey === todayKey,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    })
    nextDay++
  }

  return cells
}

export function getCalendarFetchRange(year: number, month: number): {
  start: string
  end: string
} {
  const cells = getMonthCalendarDays(year, month)
  const first = cells[0]
  const last = cells[cells.length - 1]
  // Tambah 1 hari pada end agar inklusif terhadap timestamp hingga 23:59:59
  const endExclusive = new Date(last.year, last.month, last.dayNumber + 1)

  return {
    start: first.dateKey,
    end: toDateKey(
      endExclusive.getFullYear(),
      endExclusive.getMonth(),
      endExclusive.getDate()
    ),
  }
}

export function extractDateKey(isoOrDate: string | null | undefined): string | null {
  if (!isoOrDate) return null
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(isoOrDate)
  return match ? match[1] : null
}

export function groupEventsByDate(
  events: CalendarEventItem[]
): Record<string, CalendarEventItem[]> {
  const map: Record<string, CalendarEventItem[]> = {}

  const addToDate = (dateKey: string, item: CalendarEventItem) => {
    if (!map[dateKey]) {
      map[dateKey] = []
    }
    if (!map[dateKey].some((existing) => existing.id === item.id)) {
      map[dateKey].push(item)
    }
  }

  for (const event of events) {
    const startKey = extractDateKey(event.start)
    const endKey = extractDateKey(event.end)

    if (startKey) {
      addToDate(startKey, event)
    }
    if (endKey && endKey !== startKey) {
      addToDate(endKey, event)
    }
  }

  return map
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTH_NAMES_ID[month]} ${year}`
}

export function formatFullDateLabel(dateKey: string): string {
  const [yStr, mStr, dStr] = dateKey.split('-')
  const year = Number(yStr)
  const month = Number(mStr) - 1
  const day = Number(dStr)
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
    return dateKey
  }
  const date = new Date(year, month, day)
  const weekday = WEEKDAY_LABELS[date.getDay()]?.full ?? ''
  return `${weekday}, ${day} ${MONTH_NAMES_ID[month]} ${year}`
}

export function formatEventTimeLabel(
  isoString: string | null | undefined,
  allDay: boolean
): string {
  if (allDay || !isoString) return 'Sepanjang hari'
  const match = /T(\d{2}:\d{2})/.exec(isoString)
  return match ? match[1] : 'Sepanjang hari'
}
