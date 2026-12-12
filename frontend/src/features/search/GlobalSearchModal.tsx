import { useQuery } from '@tanstack/react-query'
import {
  CheckSquare,
  Clock,
  FolderKanban,
  Lightbulb,
  Search,
  Tag,
  Target,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchGlobal, type SearchEntityType } from './searchApi'

const RECENT_KEY = 'tuntasin_recent_searches'

const TYPE_OPTIONS: { value: SearchEntityType; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'task', label: 'Tugas' },
  { value: 'project', label: 'Proyek' },
  { value: 'idea', label: 'Ide' },
  { value: 'goal', label: 'Target' },
  { value: 'category', label: 'Kategori' },
]

const TYPE_ICON = {
  task: CheckSquare,
  project: FolderKanban,
  category: Tag,
  idea: Lightbulb,
  goal: Target,
}

interface GlobalSearchModalProps {
  open: boolean
  onClose: () => void
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<SearchEntityType>('all')
  const [recent, setRecent] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
      if (Array.isArray(saved)) setRecent(saved.slice(0, 5))
    } catch {
      setRecent([])
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const trimmed = query.trim()

  const { data, isFetching } = useQuery({
    queryKey: ['global-search', trimmed, type],
    queryFn: () => searchGlobal(trimmed, type),
    enabled: open && trimmed.length >= 2,
  })

  function recordRecent(term: string) {
    const clean = term.trim()
    if (!clean) return
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 5)
    setRecent(next)
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    } catch {
      // ignore storage quota errors
    }
  }

  if (!open) return null

  const results = data?.results ?? []

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-16 backdrop-blur-[1px]">
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Pencarian Global"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tugas, proyek, kategori, ide, target, atau catatan..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
            aria-label="Tutup pencarian"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-line bg-surface-elevated/60 px-4 py-2">
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setType(opt.value)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                type === opt.value
                  ? 'bg-brand text-white'
                  : 'border border-line bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="max-h-96 overflow-y-auto p-3">
          {trimmed.length < 2 ? (
            <div className="space-y-3 p-2">
              {recent.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                    Pencarian Terakhir
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-elevated px-2.5 py-1 text-xs text-ink-secondary hover:text-ink cursor-pointer"
                      >
                        <Clock className="h-3 w-3" />
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-xs text-ink-muted">
                Ketik minimal 2 karakter untuk mencari lintas seluruh modul Tuntasin.
              </p>
            </div>
          ) : isFetching ? (
            <p className="py-8 text-center text-xs text-ink-muted">Mencari...</p>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              Tidak ditemukan hasil untuk "{trimmed}".
            </p>
          ) : (
            <ul className="space-y-1">
              {results.map((item) => {
                const Icon = TYPE_ICON[item.type] ?? Search
                return (
                  <li key={`${item.type}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => {
                        recordRecent(trimmed)
                        onClose()
                        navigate(item.route)
                      }}
                      className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-elevated cursor-pointer"
                    >
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand-strong">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-ink">{item.title}</span>
                          <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted uppercase">
                            {item.type}
                          </span>
                        </div>
                        <p className="truncate text-xs text-ink-secondary">{item.subtitle}</p>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
