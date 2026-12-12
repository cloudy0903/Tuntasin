import { apiRequest } from '@/lib/api'

export type SearchEntityType = 'all' | 'task' | 'project' | 'category' | 'idea' | 'goal'

export interface GlobalSearchResult {
  type: Exclude<SearchEntityType, 'all'>
  id: number
  title: string
  subtitle: string
  status: string
  route: string
}

export interface GlobalSearchResponse {
  query: string
  total: number
  results: GlobalSearchResult[]
}

export async function searchGlobal(
  q: string,
  type: SearchEntityType = 'all'
): Promise<GlobalSearchResponse> {
  const qs = new URLSearchParams({ q: q.trim(), type })
  return apiRequest<GlobalSearchResponse>(`/api/search?${qs.toString()}`)
}
