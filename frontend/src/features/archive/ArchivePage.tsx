import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Modal } from '@/components/ui/Modal'
import {
  fetchArchiveItems,
  permanentDeleteArchivedItem,
  restoreArchivedItem,
  type ArchiveEntityType,
  type ArchivedItem,
} from './archiveApi'

const TYPE_TABS = [
  { value: 'all', label: 'Semua' },
  { value: 'task', label: 'Tugas' },
  { value: 'project', label: 'Proyek' },
  { value: 'idea', label: 'Ide' },
  { value: 'goal', label: 'Target' },
]

const TYPE_LABEL: Record<ArchiveEntityType, string> = {
  task: 'Tugas',
  project: 'Proyek',
  idea: 'Ide',
  goal: 'Target',
}

export function ArchivePage() {
  const queryClient = useQueryClient()
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [deletingItem, setDeletingItem] = useState<ArchivedItem | null>(null)
  const [confirmText, setConfirmText] = useState('')

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['archive', typeFilter, search],
    queryFn: () => fetchArchiveItems({ type: typeFilter, search }),
  })

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['archive'] })
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    queryClient.invalidateQueries({ queryKey: ['ideas'] })
    queryClient.invalidateQueries({ queryKey: ['goals'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const restoreMutation = useMutation({
    mutationFn: (item: ArchivedItem) => restoreArchivedItem(item.type, item.id),
    onSuccess: () => {
      toast.success('Data berhasil dipulihkan ke daftar aktif.')
      invalidateAll()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const permanentDeleteMutation = useMutation({
    mutationFn: (item: ArchivedItem) => permanentDeleteArchivedItem(item.type, item.id, confirmText),
    onSuccess: () => {
      toast.success('Data berhasil dihapus secara permanen.')
      setDeletingItem(null)
      setConfirmText('')
      invalidateAll()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Archive Management</h1>
        <p className="text-sm text-ink-secondary">
          Kelola arsip tugas, proyek, ide, dan target. Pulihkan kapan saja atau hapus permanen dengan konfirmasi ganda.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setTypeFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                typeFilter === tab.value
                  ? 'bg-brand text-white'
                  : 'border border-line bg-surface text-ink-secondary hover:bg-surface-elevated hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari data arsip..."
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
            <Archive className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-ink">Arsip masih kosong</h2>
          <p className="mt-1 max-w-sm text-sm text-ink-secondary">
            Tugas, proyek, ide, atau target yang Anda arsipkan akan tampil di sini dan tetap aman dipulihkan.
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card key={`${item.type}-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand">{TYPE_LABEL[item.type]}</Badge>
                  <span className="text-[11px] text-ink-muted">
                    Diarsipkan: {new Date(item.archived_at).toLocaleString('id-ID')}
                  </span>
                </div>
                <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                {item.description && (
                  <p className="line-clamp-1 text-xs text-ink-secondary">{item.description}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={restoreMutation.isPending}
                  onClick={() => restoreMutation.mutate(item)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Pulihkan
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    setDeletingItem(item)
                    setConfirmText('')
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Permanen
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Double confirmation modal for Permanent Delete */}
      <Modal
        open={Boolean(deletingItem)}
        onClose={() => {
          setDeletingItem(null)
          setConfirmText('')
        }}
        title="Konfirmasi Hapus Permanen"
        description={`Tindakan ini tidak dapat dibatalkan. "${deletingItem?.title ?? ''}" akan dihapus selamanya dari database.`}
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="confirm-delete-input">
              Ketik <span className="font-bold text-danger">HAPUS</span> untuk melanjutkan
            </Label>
            <Input
              id="confirm-delete-input"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="HAPUS"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setDeletingItem(null)
                setConfirmText('')
              }}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={confirmText !== 'HAPUS' || permanentDeleteMutation.isPending}
              onClick={() => deletingItem && permanentDeleteMutation.mutate(deletingItem)}
            >
              {permanentDeleteMutation.isPending ? 'Menghapus...' : 'Hapus Permanen'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
