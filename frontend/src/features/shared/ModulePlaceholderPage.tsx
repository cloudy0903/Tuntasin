import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'

interface ModulePlaceholderPageProps {
  title: string
  description: string
  phase: string
}

export function ModulePlaceholderPage({ title, description, phase }: ModulePlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-secondary">{description}</p>
        </div>
        <Badge variant="brand">{phase}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Siap Dikembangkan</CardTitle>
          <CardDescription>
            Fondasi autentikasi, layout navigasi, dan preferensi pengguna sudah aktif. Modul ini
            akan dibangun pada vertical slice berikutnya sesuai Implementation Plan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
          >
            Buka Settings
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
