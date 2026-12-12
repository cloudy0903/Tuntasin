import { apiRequest, ensureCsrfCookie } from '@/lib/api'
import type { Category } from '@/types/work'

export interface CategoryPayload {
  name: string
  color: string
  icon: string
}

export async function fetchCategories(includeArchived = false): Promise<Category[]> {
  const qs = includeArchived ? '?include_archived=1' : ''
  const data = await apiRequest<{ categories: Category[] }>(`/api/categories${qs}`)
  return data.categories
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ category: Category }>('/api/categories', {
    method: 'POST',
    body: payload,
  })
  return data.category
}

export async function updateCategory(id: number, payload: CategoryPayload): Promise<Category> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ category: Category }>(`/api/categories/${id}`, {
    method: 'PUT',
    body: payload,
  })
  return data.category
}

export async function archiveCategory(id: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/categories/${id}/archive`, { method: 'POST' })
}

export async function restoreCategory(id: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/categories/${id}/restore`, { method: 'POST' })
}

export async function deleteCategory(
  id: number,
  options?: { reassign_to_category_id?: number; force_unlink?: boolean }
): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/categories/${id}`, {
    method: 'DELETE',
    body: options,
  })
}
