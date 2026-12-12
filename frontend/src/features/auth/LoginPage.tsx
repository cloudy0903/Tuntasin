import { CheckSquare, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { ApiError } from '@/lib/api'
import { useAuth } from './AuthContext'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await login({ email: email.trim(), password, remember })
      toast.success('Selamat datang kembali di Tuntasin.')
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
        if (err.errors) {
          setFieldErrors(err.errors)
        }
      } else {
        setErrorMessage('Tidak dapat terhubung ke server. Periksa koneksi Anda.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <CheckSquare className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Tuntasin</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Teman setia mengatur jadwal sibukmu.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-[0_2px_12px_rgba(16,12,36,0.04)]">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-ink">Masuk ke Workspace</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Gunakan akun pemilik untuk mengakses seluruh pekerjaan Anda.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-danger/25 bg-danger/8 px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="owner@tuntasin.local"
                  className="pl-9.5"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  hasError={Boolean(fieldErrors.email)}
                  required
                />
              </div>
              {fieldErrors.email?.[0] && (
                <p className="text-xs text-danger">{fieldErrors.email[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  className="pr-10 pl-9.5"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  hasError={Boolean(fieldErrors.password)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted hover:text-ink focus-visible:outline-none"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password?.[0] && (
                <p className="text-xs text-danger">{fieldErrors.password[0]}</p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-line-strong text-brand focus:ring-brand/30"
              />
              <span>Ingat sesi saya di perangkat ini</span>
            </label>

            <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
              Masuk
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Tuntasin Personal Work Management — Single User Workspace
        </p>
      </div>
    </div>
  )
}
