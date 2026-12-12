import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, ArchiveRestore, Edit2, Plus, Tag as TagIcon, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Modal } from '@/components/ui/Modal'
import { ApiError } from '@/lib/api'
import type { Category } from '@/types/work'
import {
  archiveCategory,
  createCategory,
  deleteCategory,
  fetchCategories,
  restoreCategory,
  updateCategory,
} from './categoriesApi'

const COLOR_PRESETS = ['#6D28D9', '#2563EB', '#0891B2', '#059669', '#D97706', '#DB2777', '#DC2626', '#64748B']

export function CategoriesPage() {
  const queryClient = useQueryClient()
  const [showArchived, setShowArchived] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [color, setColor] = useState('#6D28D9')
  const [icon, setIcon] = useState('folder')

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [reassignId, setReassignId] = useState<string>('')

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories', showArchived],
    queryFn: () => fetchCategories(showArchived),
  })

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? updateCategory(editing.id, { name: name.trim(), color, icon })
        : createCategory({ name: name.trim(), color, icon }),
    onSuccess: () => {
      toast.success(editing ? 'Kategori berhasil diperbarui.' : 'Kategori berhasil dibuat.')
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setModalOpen(false)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menyimpan kategori.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!deleteTarget) return Promise.resolve()
      const hasRelations =
        (deleteTarget.total_tasks_count ?? 0) + (deleteTarget.active_projects_count ?? 0) > 0
      return deleteCategory(
        deleteTarget.id,
        hasRelations
          ? reassignId
            ? { reassign_to_category_id: Number(reassignId) }
            : { force_unlink: true }
          : undefined
      )
    },
    onSuccess: () => {
      toast.success('Kategori berhasil dihapus.')
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setDeleteTarget(null)
      setReassignId('')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus kategori.')
    },
  })

  function openCreate() {
    setEditing(null)
    setName('')
    setColor('#6D28D9')
    setIcon('folder')
    setModalOpen(true)
  }

  function openEdit(cat: Category) {
    setEditing(cat)
    setName(cat.name)
    setColor(cat.color)
    setIcon(cat.icon)
    setModalOpen(true)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    saveMutation.mutate()
  }

  const otherActiveCategories = categories.filter((c) => !c.archived_at && c.id !== deleteTarget?.id)

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Categories</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Kelompokkan tugas, proyek, dan ide berdasarkan bidang pekerjaan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowArchived((prev) => !prev)}
          >
            {showArchived ? 'Sembunyikan Arsip' : 'Tampilkan Arsip'}
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Kategori
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-32 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <TagIcon className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-sm font-medium text-ink">Belum ada kategori</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Buat kategori pertama untuk mulai mengelompokkan pekerjaan Anda.
            </p>
            <Button className="mt-4" onClick={openCreate}>
              Buat Kategori
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Card key={cat.id} className="transition-colors hover:border-line-strong">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <TagIcon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink">{cat.name}</h3>
                      {cat.archived_at && <Badge variant="warning">Diarsipkan</Badge>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
                      aria-label={`Ubah ${cat.name}`}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    {cat.archived_at ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await restoreCategory(cat.id)
                          toast.success('Kategori dipulihkan.')
                          queryClient.invalidateQueries({ queryKey: ['categories'] })
                        }}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-success cursor-pointer"
                        aria-label={`Pulihkan ${cat.name}`}
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await archiveCategory(cat.id)
                          toast.success('Kategori diarsipkan.')
                          queryClient.invalidateQueries({ queryKey: ['categories'] })
                        }}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-warning cursor-pointer"
                        aria-label={`Arsipkan ${cat.name}`}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-danger cursor-pointer"
                      aria-label={`Hapus ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center tabular-nums">
                  <div>
                    <p className="text-base font-semibold text-ink">{cat.total_tasks_count ?? 0}</p>
                    <p className="text-[11px] text-ink-muted">Tugas</p>
                  </div>
                  <div>
                    <p className="text-base font-semibold text-success">
                      {cat.completed_tasks_count ?? 0}
                    </p>
                    <p className="text-[11px] text-ink-muted">Selesai</p>
                  </div>
                  <div>
                    <p className="text-base font-semibold text-brand">
                      {cat.active_projects_count ?? 0}
                    </p>
                    <p className="text-[11px] text-ink-muted">Proyek</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kategori' : 'Kategori Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Nama Kategori</Label>
            <Input
              id="cat-name"
              placeholder="Contoh: Pengembangan Software"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Warna Kategori</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setColor(preset)}
                  className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                    color === preset ? 'scale-110 border-ink' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: preset }}
                  aria-label={`Pilih warna ${preset}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {editing ? 'Simpan Perubahan' : 'Buat Kategori'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null)
          setReassignId('')
        }}
        title="Hapus Kategori"
        description={`Anda akan menghapus kategori "${deleteTarget?.name ?? ''}".`}
        size="sm"
      >
        <div className="space-y-4">
          {((deleteTarget?.total_tasks_count ?? 0) + (deleteTarget?.active_projects_count ?? 0)) > 0 && (
            <div className="space-y-2 rounded-lg border border-warning/30 bg-warning/8 p-3 text-xs text-ink">
              <p>
                Kategori ini masih dipakai oleh{' '}
                <strong>{deleteTarget?.total_tasks_count ?? 0} tugas</strong> dan{' '}
                <strong>{deleteTarget?.active_projects_count ?? 0} proyek</strong>. Pilih kategori
                tujuan pemindahan atau biarkan kosong untuk melepas relasi.
              </p>
              <select
                className="flex h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs text-ink"
                value={reassignId}
                onChange={(e) => setReassignId(e.target.value)}
              >
                <option value="">Lepas kategori (tanpa kategori)</option>
                {otherActiveCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    Pindahkan ke: {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => deleteMutation.mutate()}
              isLoading={deleteMutation.isPending}
            >
              Hapus Kategori
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
