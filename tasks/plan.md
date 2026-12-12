# Implementation Plan: Tuntasin (Personal Work Management System)

Source spec: [PRD-000.MD](file:///D:/Codingan/Tuntasin/PRD-000.MD) (`PRD-TUN-001` v1.0)

## Overview
Tuntasin adalah aplikasi web *Personal Work Management System* (single-user, Bahasa Indonesia, zona waktu default `Asia/Makassar` / WITA) yang menyatukan pengelolaan tugas, subtugas, proyek, kategori, kalender, ide & catatan, target & milestone, pengingat terjadwal, pusat notifikasi, laporan produktivitas (export PDF & Excel), pencarian global, dan arsip dalam satu ekosistem terintegrasi. Sistem dibangun menggunakan **Laravel 12 (PHP 8.3+)** sebagai Modular Monolith REST API di dalam **Docker** (`php-fpm`, `nginx`, `mysql:8.0`, `queue`, `scheduler`) dan **React 18 + TypeScript + Vite + Tailwind CSS 4 + shadcn/ui** sebagai frontend SPA.

## Architecture Decisions
1. **Dockerized Backend + Native/Containerized Frontend:**
   - Karena PHP, Composer, dan MySQL belum terpasang langsung di Windows host, backend Laravel 12, MySQL 8, Laravel Queue worker, dan Laravel Scheduler dijalankan via `docker compose` (`docker/php/Dockerfile`, `docker/nginx/default.conf`, `docker-compose.yml`).
   - Frontend React 18 (Vite) dijalankan langsung menggunakan Node.js lokal (v26) untuk HMR cepat, dengan proxy `/api` dan `/sanctum` ke Nginx container (`http://localhost:8000`).
2. **Modular Monolith Backend (`backend/app/Modules/<Domain>`):**
   - Domain dipisahkan rapi: `Authentication`, `Dashboard`, `Tasks`, `Projects`, `Categories`, `Calendar`, `Ideas`, `Goals`, `Reminders`, `Notifications`, `Reports`, `Archive`, `Settings`, `Search`, `ActivityLogs`.
   - Setiap modul memiliki `Controllers`, `Requests`, `Resources`, `Services`, dan `Models` (atau shared models di `app/Models` dengan Service layer per modul) agar mudah dirawat dan file tetap ringkas (<300 baris).
3. **Single-User Authentication (Laravel Sanctum):**
   - Registrasi publik dinonaktifkan (BR-011, FR-001). Akun pemilik dibuat melalui Seeder / artisan command.
   - Autentikasi menggunakan Sanctum SPA cookie-based session (CSRF + HttpOnly cookie) dengan rate limiting login dan proteksi semua endpoint privat via middleware `auth:sanctum`.
4. **Timezone & Derived Overdue Rule:**
   - Semua timestamp disimpan dalam UTC di MySQL 8 dan diformat/diproses sesuai preferensi zona waktu pengguna (`Asia/Makassar` default) pada layer API & UI (BR-010).
   - `overdue` adalah atribut turunan (`due_date < now() && status !== 'completed' && archived_at === null`), bukan status pekerjaan utama (BR-005, BR-006).
5. **UI/UX Design Direction (Anti-Slop):**
   - Identitas visual Tuntasin: Primary Violet/Purple, Secondary Lavender, permukaan White / Soft Neutral (Light & Dark Mode), tipografi sans-serif bersih, ikon Lucide konsisten, modal untuk form cepat, drawer untuk detail, toast feedback (tanpa `window.alert`), skeleton loading, dan empty state yang jelas.

## Proposed Repository Structure
```text
D:\Codingan\Tuntasin\
├── docker-compose.yml
├── docker/
│   ├── php/Dockerfile
│   └── nginx/default.conf
├── backend/                     # Laravel 12 Modular Monolith REST API
│   ├── app/
│   │   ├── Models/
│   │   ├── Modules/
│   │   │   ├── Authentication/
│   │   │   ├── Dashboard/
│   │   │   ├── Tasks/
│   │   │   ├── Projects/
│   │   │   ├── Categories/
│   │   │   ├── Calendar/
│   │   │   ├── Ideas/
│   │   │   ├── Goals/
│   │   │   ├── Reminders/
│   │   │   ├── Notifications/
│   │   │   ├── Reports/
│   │   │   ├── Archive/
│   │   │   ├── Settings/
│   │   │   ├── Search/
│   │   │   └── ActivityLogs/
│   │   └── Console/
│   ├── database/
│   │   ├── migrations/          # 16+ tabel inti PRD Section 8.1
│   │   └── seeders/             # OwnerUserSeeder, DefaultCategorySeeder
│   ├── routes/api.php
│   └── tests/Feature/           # PHPUnit / Pest API & Feature tests
├── frontend/                    # React 18 + TS + Vite + Tailwind CSS 4 + shadcn/ui
│   ├── src/
│   │   ├── app/                 # Router, Providers (QueryClient, Theme, Auth)
│   │   ├── components/          # ui/ (shadcn), layout/ (Sidebar, Topbar), shared/
│   │   ├── features/            # Modular per domain (auth, dashboard, tasks, projects, ...)
│   │   ├── lib/                 # api client, date/timezone helpers, utils
│   │   └── types/               # TypeScript contracts
│   ├── tests/                   # Vitest unit/component tests
│   └── e2e/                     # Playwright E2E tests
└── tasks/
    ├── plan.md
    └── todo.md
```

## Database Schema Overview (PRD Section 8.1)
16 entitas inti + pivot pendukung:
1. `users` — id, name, email, password, avatar_path, remember_token, timestamps
2. `settings` — id, user_id (FK unique), language (`id`), timezone (`Asia/Makassar`), date_format (`DD/MM/YYYY`), time_format (`24h`), theme (`light`), notification_preferences (JSON), reminder_defaults (JSON), timestamps
3. `categories` — id, user_id (FK), name (unique per user), color, icon, archived_at, timestamps
4. `projects` — id, user_id (FK), category_id (FK nullable), name, description, status (`planning|active|on_hold|completed|archived`), priority (`low|medium|high|urgent`), start_date, target_completion_date, color, icon, notes, archived_at, deleted_at, timestamps
5. `tasks` — id, user_id (FK), category_id (FK nullable), project_id (FK nullable), title, description, priority (`low|medium|high|urgent`), status (`not_started|in_progress|waiting|completed`), start_date, due_date, estimated_duration, actual_duration, notes, completed_at, archived_at, deleted_at, timestamps
6. `subtasks` — id, task_id (FK cascade), title, is_completed, sort_order, timestamps
7. `project_milestones` — id, project_id (FK cascade), title, description, target_date, status (`pending|completed`), completed_at, timestamps
8. `tags` — id, user_id (FK), name (unique per user), color, timestamps
9. `task_tag` — task_id (FK), tag_id (FK) (composite PK)
10. `ideas` — id, user_id (FK), category_id (FK nullable), title, description, status (`inbox|developing|implemented|archived`), notes, converted_task_id (FK nullable), converted_project_id (FK nullable), archived_at, deleted_at, timestamps (+ `idea_tag` pivot)
11. `goals` — id, user_id (FK), title, description, goal_type (`short_term|long_term`), start_date, target_date, status (`not_started|in_progress|completed|on_hold|cancelled`), progress (0–100), notes, archived_at, deleted_at, timestamps (+ `goal_project` pivot)
12. `goal_milestones` — id, goal_id (FK cascade), title, target_date, is_completed, completed_at, timestamps
13. `reminders` — id, user_id (FK), remindable_type, remindable_id, reminder_type (`task|deadline|project|milestone`), remind_at, status (`pending|processing|sent|cancelled|failed`), channel (`in_app`), is_active, sent_at, timestamps
14. `notifications` — id, user_id (FK), type (`reminder|upcoming_deadline|overdue_task|project_milestone|system`), title, message, related_type, related_id, read_at, timestamps
15. `attachments` — id, user_id (FK), attachable_type, attachable_id, file_name, file_path, mime_type, file_size, timestamps
16. `activity_logs` — id, user_id (FK), action_type, entity_type, entity_id, summary, metadata (JSON), created_at (immutable, tanpa updated_at)

## Task List

### Phase 1: Foundation & Environment
- [x] Task 1: Setup Docker environment (PHP 8.3-FPM, Nginx, MySQL 8, Queue, Scheduler) & inisialisasi Laravel 12
- [x] Task 2: Inisialisasi Frontend React 18 + TypeScript + Vite + Tailwind CSS 4 + shadcn/ui + Vitest + Playwright
- [x] Task 3: Single-User Authentication (FR-001) & Owner Seeder (Laravel Sanctum + Login UI + Rate Limiting)
- [x] Task 4: App Shell, Responsive Navigation & Settings (FR-015)

### Checkpoint 1: Foundation
- [x] Docker containers berjalan stabil (`app`, `nginx`, `mysql`, `queue`, `scheduler`)
- [x] Login/logout, proteksi route privat, theme switcher, dan halaman Settings lulus test (PHPUnit + Vitest)

### Phase 2: Core Modules
- [x] Task 5: Category Management (FR-006) — 7 default categories, CRUD, warna/ikon, safe delete
- [x] Task 6: Task Management (FR-003) — CRUD, views (All/My Day/Upcoming/Overdue/Completed/Filters), duplicate, archive
- [x] Task 7: Subtask Management (FR-004) & Attachments (Task/Project file upload aman)
- [x] Task 8: Project Management & Milestones (FR-005) — CRUD, detail view, auto progress %, timeline, archive
- [x] Task 9: Dashboard (FR-002) & Activity Logs (FR-016) — statistik live, Recharts, quick actions, immutable logs
- [x] Task 10: Calendar & Timeline (FR-007) — FullCalendar (Month/Week/Day/Agenda), filter, quick create

### Checkpoint 2: Core Modules
- [x] Seluruh alur inti (Kategori -> Proyek -> Tugas -> Subtugas -> Dashboard -> Kalender) terintegrasi penuh
- [x] Semua backend Feature tests & frontend Vitest lulus

### Phase 3: Productivity Modules
- [x] Task 11: Ideas & Notes (FR-008) — CRUD, tags, Convert to Task & Convert to Project tanpa hapus sumber
- [x] Task 12: Goals & Milestones (FR-009) — Short/Long-term goals, milestones, relasi proyek, progress
- [x] Task 13: Reminder System (FR-010) — Polymorphic reminders, Laravel Scheduler + Queue, duplicate prevention
- [x] Task 14: Notification Center (FR-011) — Daftar notifikasi, unread count, mark read, filter, deep link

### Checkpoint 3: Productivity Modules
- [x] Konversi ide, tracking target, dan eksekusi scheduler -> queue -> notification center terverifikasi

### Phase 4: Monitoring, Search, Archive & QA Preflight
- [x] Task 15: Reports & Analytics (FR-012) — Grafik produktivitas multi-filter + Export PDF & Excel
- [x] Task 16: Global Search (FR-014) & Archive Management (FR-013) — Pencarian lintas entitas + Restore/Permanent Delete
- [x] Task 17: E2E Regression Suite, Responsive Check & Security Audit (`vibe-security` / OWASP)
- [x] Task 18: Dokumentasi Deployment, Changelog & Sinkronisasi Memori Obsidian

### Checkpoint 4: MVP Ready (Tuntasin v1.0)
- [x] Seluruh 16 Global Acceptance Criteria (PRD Section 13.2) terpenuhi
- [x] Semua test hijau (`PASS`), build produksi bersih, audit keamanan tuntas

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Docker Desktop belum menyala / volume bind mount lambat di Windows | High | Verifikasi `docker info` di awal Task 1; simpan `vendor/` dan `node_modules/` dengan volume/strategi optimal |
| Konflik kompatibilitas package (Laravel 12, Tailwind CSS 4, shadcn/ui, FullCalendar, Recharts) | Med | Gunakan Context7 sebelum instalasi & kunci versi di `composer.lock` / `package-lock.json` |
| Duplicate reminder dispatch saat scheduler berjalan | High | Gunakan atomic DB transaction + status lock (`pending` -> `processing` -> `sent`) dan unique job guard |
| Inkonsistensi timezone antara MySQL, Laravel, dan browser | Med | Simpan UTC di DB, konversi konsisten berdasarkan `settings.timezone` (`Asia/Makassar`) |
| Scope MVP sangat luas (16 FR) | High | Eksekusi ketat per vertical slice kecil dengan checkpoint pengujian di setiap akhir fase |

## Open Questions
- Kredensial default untuk akun pemilik (seeder lokal): default `owner@tuntasin.local` / password dari `.env` (`OWNER_DEFAULT_PASSWORD`), bisa diubah di Settings setelah login pertama.
 