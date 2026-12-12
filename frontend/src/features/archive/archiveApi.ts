import { apiRequest } from '@/lib/api'

export type ArchiveEntityType = 'task' | 'project' | 'idea' | 'goal'

export interface ArchivedItem {
  type: ArchiveEntityType
  id: number
  title: string
  description: string | null
  status: string
  archived_at: string
}

export async function fetchArchiveItems(params: {
  type?: string
  search?: string
} = {}): Promise<ArchivedItem[]> {
  const qs = new URLSearchParams()
  if (params.type && params.type !== 'all') qs.set('type', params.type)
  if (params.search?.trim()) qs.set('search', params.search.trim())

  const query = qs.toString()
  const res = await apiRequest<{ items: ArchivedItem[] }>(`/api/archive${query ? `?${query}` : ''}`)
  return res.items
}

export async function restoreArchivedItem(type: ArchiveEntityType, id: number): Promise<void> {
  await apiRequest(`/api/archive/${type}/${id}/restore`, { method: 'POST' })
}

export async function permanentDeleteArchivedItem(
  type: ArchiveEntityType,
  id: number,
  confirmation: string
): Promise<void> {
  await apiRequest(`/api/archive/${type}/${id}/permanent`, {
    method: 'DELETE',
    body: { confirmation },
  })
}
