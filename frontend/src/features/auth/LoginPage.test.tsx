import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/ThemeProvider'
import { AuthProvider } from './AuthContext'
import { LoginPage } from './LoginPage'
import * as authApi from './authApi'
import { ApiError } from '@/lib/api'

vi.mock('./authApi', async () => {
  const actual = await vi.importActual<typeof authApi>('./authApi')
  return {
    ...actual,
    fetchMe: vi.fn(),
    login: vi.fn(),
  }
})

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(authApi.fetchMe).mockResolvedValue(null)
  })

  it('menampilkan form login Tuntasin tanpa opsi registrasi publik', async () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    )

    expect(screen.getByText('Tuntasin')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Masuk' })).toBeInTheDocument()
    expect(screen.queryByText(/daftar/i)).not.toBeInTheDocument()
  })

  it('menampilkan pesan kesalahan informatif saat kredensial tidak valid', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError('Email atau password tidak sesuai.', 422, {
        email: ['Kredensial yang dimasukkan tidak valid.'],
      })
    )

    const user = userEvent.setup()

    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    )

    await user.type(screen.getByLabelText('Email'), 'owner@tuntasin.local')
    await user.type(screen.getByLabelText('Password'), 'salah123')
    await user.click(screen.getByRole('button', { name: 'Masuk' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email atau password tidak sesuai.')
    })
  })
})
