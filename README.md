# Tuntasin — Personal Work Management System

> **Teman setia mengatur jadwal sibukmu.**

Tuntasin adalah aplikasi web *Personal Work Management System* (single-user, Bahasa Indonesia, zona waktu default `Asia/Makassar` / WITA) untuk mengelola tugas, subtugas, proyek, kategori, kalender, ide & catatan, target & milestone, pengingat terjadwal, pusat notifikasi, laporan produktivitas (PDF & Excel), pencarian global, dan arsip dalam satu ekosistem terintegrasi.

---

## Arsitektur & Tech Stack

- **Backend (`backend/`):** Laravel 12 (PHP 8.3), Modular Monolith (`app/Modules/<Domain>/`), Laravel Sanctum SPA Auth, MySQL 8, Database Queue Worker, Laravel Scheduler, DomPDF (`barryvdh/laravel-dompdf`), dan OpenSpout (`openspout/openspout`).
- **Frontend (`frontend/`):** React 19 + TypeScript + Vite + Tailwind CSS 4 + TanStack Query + Recharts + FullCalendar v7 + Lucide Icons + Sonner Toast + Vitest.
- **Infrastruktur (`docker-compose.yml`):** 5 container (`app`, `nginx` di port `8095`, `mysql` di port `3309`, `queue`, `scheduler`).

---

## Panduan Instalasi & Menjalankan Aplikasi

### 1. Menyalakan Backend & Database (Docker)
```powershell
docker compose up -d --build
docker compose exec app php artisan migrate --seed
```
- API Nginx berjalan di: `http://localhost:8095` (`GET /api/health`)
- MySQL 8 berjalan di host port: `3309`
- Akun pemilik default (seeder lokal): `owner@tuntasin.local` (ubah password melalui menu **My Profile** setelah login pertama).

### 2. Menyalakan Frontend (Vite Dev Server)
```powershell
cd frontend
npm install
npm run dev
```
- Aplikasi web berjalan di: `http://localhost:5173` (proxy otomatis `/api` dan `/sanctum` ke `http://localhost:8095`).

---

## Operasional Queue & Scheduler

- **Queue Worker (`tuntasin-queue`):** Menjalankan `php artisan queue:work --sleep=3 --tries=3 --max-time=3600` secara otomatis untuk memproses `SendReminderNotificationJob` dengan proteksi idempotensi (`pending -> processing -> sent` + unique `dedupe_key`).
- **Scheduler (`tuntasin-scheduler`):** Menjalankan `php artisan schedule:run` setiap menit untuk:
  - `reminders:dispatch` — setiap menit (`withoutOverlapping`).
  - `notifications:scan-deadlines` — setiap jam (`withoutOverlapping`).
- Verifikasi jadwal aktif:
  ```powershell
  docker compose exec app php artisan schedule:list
  ```

---

## Menjalankan Pengujian & Build

### Backend (PHPUnit)
```powershell
docker compose exec app php artisan test
```

### Frontend (Vitest & Production Build)
```powershell
cd frontend
npm run test
npm run build
```

---

## Backup & Restore Database MySQL

### Backup
```powershell
docker compose exec mysql mysqldump -u tuntasin -ptuntasin_dev_password tuntasin > backup-tuntasin.sql
```

### Restore
```powershell
Get-Content backup-tuntasin.sql | docker compose exec -T mysql mysql -u tuntasin -ptuntasin_dev_password tuntasin
```
