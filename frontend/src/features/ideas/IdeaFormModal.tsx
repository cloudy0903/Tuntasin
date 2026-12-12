import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Modal } from '@/components/ui/Modal'
import type { Category, Idea, IdeaStatus } from '@/types/work'
import type { IdeaPayload } from './ideasApi'

interface IdeaFormModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (payload: IdeaPayload) => Promise<void>
  initialData?: Idea | null
  categories: Category[]
  submitting?: boolean
}

export function IdeaFormModal({
  open,
  onClose,
  onSubmit,
  initialData,
  categories,
  submitting = false,
}: IdeaFormModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState<IdeaStatus>('inbox')
  const [notes, setNotes] = useState('')
  const [tagsText, setTagsText] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(initialData?.title ?? '')
    setDescription(initialData?.description ?? '')
    setCategoryId(initialData?.category_id ? String(initialData.category_id) : '')
    setStatus(initialData?.status ?? 'inbox')
    setNotes(initialData?.notes ?? '')
    setTagsText(initialData?.tags?.map((t) => t.name).join(', ') ?? '')
  }, [open, initialData])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return

    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    await onSubmit({
      title: title.trim(),
      description: description.trim() || null,
      category_id: categoryId ? Number(categoryId) : null,
      status,
      notes: notes.trim() || null,
      tags,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit Ide & Catatan' : 'Tambah Ide Baru'}
      description="Simpan ide tanpa perlu deadline. Kapan saja bisa dikonversi menjadi tugas atau proyek."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="idea-title">Judul Ide *</Label>
          <Input
            id="idea-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Aplikasi pencatat pengeluaran harian"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="idea-category">Kategori</Label>
            <select
              id="idea-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="">Tanpa kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="idea-status">Status</Label>
            <select
              id="idea-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IdeaStatus)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="inbox">Inbox</option>
              <option value="developing">Developing</option>
              <option value="implemented">Implemented</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="idea-description">Deskripsi Singkat</Label>
          <textarea
            id="idea-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Apa inti dari ide ini?"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="idea-notes">Catatan Detail</Label>
          <textarea
            id="idea-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Referensi, sketsa alur, atau poin penting..."
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="idea-tags">Tag (pisahkan dengan koma)</Label>
          <Input
            id="idea-tags"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="produk, konten, riset"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={submitting || !title.trim()}>
            {submitting ? 'Menyimpan...' : initialData ? 'Simpan Perubahan' : 'Simpan Ide'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
