# Tuntasin — Task Breakdown (Vertical Slices)

Referensi: [tasks/plan.md](file:///D:/Codingan/Tuntasin/tasks/plan.md) | [PRD-000.MD](file:///D:/Codingan/Tuntasin/PRD-000.MD)

---

## Phase 1: Foundation & Environment

### Task 1: Setup Docker Environment & Inisialisasi Laravel 12
**Description:** Menyiapkan `docker-compose.yml` (`app` PHP 8.3-FPM + Composer + ekstensi MySQL/GD/Zip/Intl, `nginx`, `mysql:8.0`, `queue`, `scheduler`) dan menginisialisasi proyek Laravel 12 di `backend/` lengkap dengan konfigurasi database, Sanctum, CORS, dan healthcheck API.
**Acceptance criteria:**
- [ ] `docker compose up -d` berhasil menyalakan semua service tanpa error.
- [ ] `GET /api/health` mengembalikan HTTP 200 dengan status database `connected`.
- [ ] Struktur Modular Monolith `backend/app/Modules/` siap digunakan.
**Verification:**
- [ ] Tests pass: `docker compose exec app php artisan test`
- [ ] Manual check: `curl http://localhost:8000/api/health` mengembalikan JSON valid.
**Dependencies:** None
**Files likely touched:** `docker-compose.yml`, `docker/php/Dockerfile`, `docker/nginx/default.conf`, `backend/routes/api.php`, `backend/.env.example`
**Estimated scope:** Medium (5 files + Laravel scaffold)

### Task 2: Inisialisasi Frontend React 18 + TS + Vite + Tailwind CSS 4 + shadcn/ui
**Description:** Menginisialisasi proyek frontend di `frontend/` dengan React 18, TypeScript, Vite (proxy `/api` & `/sanctum` ke Nginx), Tailwind CSS 4, design tokens Tuntasin (Primary Violet, Secondary Lavender, Light/Dark mode), shadcn/ui base components, Vitest, dan Playwright.
**Acceptance criteria:**
- [ ] `npm run dev` dan `npm run build` berjalan bersih tanpa error TypeScript.
- [ ] Design tokens Tuntasin (Violet/Lavender, tipografi sans-serif, dark mode) terkonfigurasi.
- [ ] Vitest dan Playwright terpasang dan lulus sample test.
**Verification:**
- [ ] Tests pass: `npm run test` (Vitest)
- [ ] Build succeeds: `npm run build`
**Dependencies:** Task 1
**Files likely touched:** `frontend/package.json`, `frontend/vite.config.ts`, `frontend/src/index.css`, `frontend/src/lib/api.ts`
**Estimated scope:** Medium (4+ files + Vite scaffold)

### Task 3: Single-User Authentication (FR-001) & Owner Seeder
**Description:** Mengimplementasikan autentikasi single-user menggunakan Laravel Sanctum (tanpa registrasi publik), seeder akun pemilik, login/logout, remember me, rate limiting percobaan login, ubah password, proteksi endpoint privat, serta halaman Login & My Profile di React.
**Acceptance criteria:**
- [ ] Login valid mengembalikan session aktif; kredensial salah menampilkan pesan error informatif & terkena rate limit setelah percobaan berlebih.
- [ ] Endpoint privat mengembalikan 401 saat belum login; setelah logout akses privat ditolak.
- [ ] Registrasi publik tidak tersedia; ubah password memvalidasi password lama.
**Verification:**
- [ ] Tests pass: `AuthTest` (PHPUnit) + `LoginForm.test.tsx` (Vitest) + `auth.spec.ts` (Playwright)
- [ ] Build succeeds: `npm run build`
**Dependencies:** Task 1, Task 2
**Files likely touched:** `backend/app/Modules/Authentication/*`, `backend/database/seeders/OwnerUserSeeder.php`, `frontend/src/features/auth/*`
**Estimated scope:** Medium (5 files)

### Task 4: App Shell, Responsive Navigation & Settings (FR-015)
**Description:** Membangun layout utama Tuntasin (Sidebar collapsible desktop + mobile drawer, Topbar dengan Global Search trigger, Quick Add button, Notification Bell, Theme Switcher, User Profile menu) serta modul `settings` (bahasa, zona waktu `Asia/Makassar`, format tanggal `DD/MM/YYYY`, format waktu 24 jam, tema).
**Acceptance criteria:**
- [ ] Navigasi memuat seluruh menu PRD (Workspace, Management, Preferences) dan responsif di desktop & mobile.
- [ ] Perubahan tema (Light/Dark) dan preferensi Settings tersimpan ke database dan bertahan setelah refresh.
**Verification:**
- [ ] Tests pass: `SettingsTest` (PHPUnit) + `AppShell.test.tsx` (Vitest)
- [ ] Build succeeds: `npm run build`
**Dependencies:** Task 3
**Files likely touched:** `backend/database/migrations/*_create_settings_table.php`, `backend/app/Modules/Settings/*`, `frontend/src/components/layout/*`, `frontend/src/features/settings/*`
**Estimated scope:** Medium (5 files)

### Checkpoint 1: Foundation
- [ ] Semua container Docker aktif & stabil
- [ ] Semua test Phase 1 lulus (PHPUnit, Vitest, Playwright)
- [ ] Review dengan pengguna sebelum masuk Phase 2

---

## Phase 2: Core Modules

### Task 5: Category Management (FR-006)
**Description:** Membuat migrasi `categories`, seeder 7 kategori default PRD, CRUD API & UI kategori dengan custom warna & ikon, archive kategori, statistik jumlah tugas per kategori, dan penanganan relasi aman (konfirmasi/pemindahan tugas) saat kategori yang digunakan akan dihapus.
**Acceptance criteria:**
- [ ] 7 kategori default tersedia otomatis saat seeding.
- [ ] Nama kategori unik per pengguna; penghapusan kategori terpakai menawarkan pemindahan ke kategori lain (mis. Other).
**Verification:**
- [ ] Tests pass: `CategoryTest` (PHPUnit) + `CategoriesPage.test.tsx` (Vitest)
**Dependencies:** Task 4
**Files likely touched:** `backend/database/migrations/*_create_categories_table.php`, `backend/app/Modules/Categories/*`, `frontend/src/features/categories/*`
**Estimated scope:** Medium (4 files)

### Task 6: Task Management (FR-003)
**Description:** Membuat migrasi `tasks`, `tags`, `task_tag`, CRUD API lengkap dengan derived `is_overdue`, operasi complete/reopen/duplicate/archive, serta halaman My Tasks & My Inbox dengan view filter (All, My Day, Upcoming, Overdue, Completed, By Project, By Category, By Priority), modal form, drawer detail, dan konfirmasi hapus.
**Acceptance criteria:**
- [ ] Judul wajib diisi; tugas dapat dibuat dengan atau tanpa proyek/deadline.
- [ ] Tugas lewat deadline & belum selesai otomatis ditandai overdue; tugas selesai tidak overdue dan bisa dibuka kembali.
- [ ] Seluruh operasi bertahan setelah refresh halaman.
**Verification:**
- [ ] Tests pass: `TaskTest` (PHPUnit) + `TasksPage.test.tsx` (Vitest) + `tasks.spec.ts` (Playwright)
**Dependencies:** Task 5
**Files likely touched:** `backend/database/migrations/*_create_tasks_table.php`, `backend/app/Modules/Tasks/*`, `frontend/src/features/tasks/*`
**Estimated scope:** Medium (5 files)

### Task 7: Subtask Management (FR-004) & Attachments
**Description:** Menambahkan manajemen subtask 1 tingkat di dalam detail task (CRUD, toggle selesai, progres bar otomatis tanpa mengubah status task induk secara paksa) serta sistem `attachments` polimorfik dengan validasi MIME/ukuran file aman untuk Task dan Project.
**Acceptance criteria:**
- [ ] Subtask terikat pada 1 task induk dan menghitung rasio penyelesaian (mis. 2/5).
- [ ] Upload file tervalidasi tipe & ukuran, tersimpan privat di storage, dan dapat diunduh/dihapus dengan aman.
**Verification:**
- [ ] Tests pass: `SubtaskTest` & `AttachmentTest` (PHPUnit) + `SubtaskList.test.tsx` (Vitest)
**Dependencies:** Task 6
**Files likely touched:** `backend/database/migrations/*_create_subtasks_table.php`, `backend/database/migrations/*_create_attachments_table.php`, `backend/app/Modules/Tasks/*`, `frontend/src/features/tasks/components/*`
**Estimated scope:** Medium (4 files)

### Task 8: Project Management & Milestones (FR-005)
**Description:** Membuat migrasi `projects` & `project_milestones`, CRUD proyek, halaman detail proyek (Daftar Tugas, Progress % otomatis dari tugas aktif non-arsip, Timeline, Milestones, Notes, Attachments), serta fitur archive proyek tanpa menghapus riwayat tugas.
**Acceptance criteria:**
- [ ] Proyek baru tanpa tugas menampilkan progress 0%.
- [ ] Mengubah status tugas terkait langsung memperbarui persentase progress proyek.
- [ ] Proyek yang diarsipkan hilang dari daftar aktif namun riwayat tugas tetap terjaga.
**Verification:**
- [ ] Tests pass: `ProjectTest` (PHPUnit) + `ProjectsPage.test.tsx` (Vitest)
**Dependencies:** Task 6, Task 7
**Files likely touched:** `backend/database/migrations/*_create_projects_table.php`, `backend/app/Modules/Projects/*`, `frontend/src/features/projects/*`
**Estimated scope:** Medium (5 files)

### Task 9: Dashboard (FR-002) & Activity Logs (FR-016)
**Description:** Membuat tabel immutable `activity_logs` yang merekam aksi penting lintas modul, serta API & UI Dashboard (Welcome Section, 6 Statistics Cards, My Priorities, Today's Tasks, Upcoming Deadlines, Active Projects, Productivity Overview via Recharts, Recent Activities, dan Quick Actions).
**Acceptance criteria:**
- [ ] Semua angka statistik berasal dari database dan langsung mencerminkan perubahan status tugas/proyek.
- [ ] Activity logs tersimpan otomatis dan tidak dapat diubah melalui operasi pengguna biasa.
**Verification:**
- [ ] Tests pass: `DashboardTest` & `ActivityLogTest` (PHPUnit) + `DashboardPage.test.tsx` (Vitest)
**Dependencies:** Task 6, Task 8
**Files likely touched:** `backend/database/migrations/*_create_activity_logs_table.php`, `backend/app/Modules/Dashboard/*`, `backend/app/Modules/ActivityLogs/*`, `frontend/src/features/dashboard/*`
**Estimated scope:** Medium (5 files)

### Task 10: Calendar & Timeline (FR-007)
**Description:** Membangun endpoint agregasi kalender & halaman Calendar menggunakan FullCalendar (Month, Week, Day, Agenda) yang menampilkan Tasks bertanggal, Project Milestones, dan Reminders secara berbeda secara visual, lengkap dengan filter kategori/proyek, navigasi tanggal sesuai zona waktu pengguna, dan Quick Create Task.
**Acceptance criteria:**
- [ ] 100% task dengan deadline tampil pada kalender; task tanpa tanggal tidak tampil sebagai event bertanggal.
- [ ] Kalender membedakan Task, Milestone, dan Reminder secara visual + teks/ikon.
- [ ] Perubahan tanggal task langsung memperbarui kalender.
**Verification:**
- [ ] Tests pass: `CalendarTest` (PHPUnit) + `calendar.spec.ts` (Playwright)
**Dependencies:** Task 6, Task 8
**Files likely touched:** `backend/app/Modules/Calendar/*`, `frontend/src/features/calendar/*`
**Estimated scope:** Medium (4 files)

### Checkpoint 2: Core Modules
- [ ] Seluruh alur Core Modules lulus PHPUnit, Vitest, dan Playwright E2E
- [ ] Build produksi frontend bersih tanpa error
- [ ] Review dengan pengguna sebelum masuk Phase 3

---

## Phase 3: Productivity Modules

### Task 11: Ideas & Notes (FR-008)
**Description:** Membuat migrasi `ideas` & `idea_tag`, CRUD ide & catatan tanpa kewajiban deadline, pencarian & filter status (`inbox|developing|implemented|archived`), serta fitur Convert to Task dan Convert to Project dengan menautkan referensi tanpa menghapus ide sumber.
**Acceptance criteria:**
- [ ] Ide dapat disimpan tanpa deadline dan dicari berdasarkan judul/deskripsi/tag.
- [ ] Konversi ke Task atau Project membuat entitas baru dan tetap mempertahankan catatan sumber beserta tautannya.
**Verification:**
- [ ] Tests pass: `IdeaTest` (PHPUnit) + `IdeasPage.test.tsx` (Vitest)
**Dependencies:** Task 6, Task 8
**Files likely touched:** `backend/database/migrations/*_create_ideas_table.php`, `backend/app/Modules/Ideas/*`, `frontend/src/features/ideas/*`
**Estimated scope:** Medium (4 files)

### Task 12: Goals & Milestones (FR-009)
**Description:** Membuat migrasi `goals`, `goal_milestones`, dan `goal_project`, CRUD target jangka pendek/panjang, manajemen milestone target, penautan target dengan proyek, serta visualisasi progres pencapaian.
**Acceptance criteria:**
- [ ] Satu target dapat memiliki banyak milestone dan terhubung ke proyek.
- [ ] Progres target dapat diperbarui dan target selesai terdokumentasi rapi.
**Verification:**
- [ ] Tests pass: `GoalTest` (PHPUnit) + `GoalsPage.test.tsx` (Vitest)
**Dependencies:** Task 8
**Files likely touched:** `backend/database/migrations/*_create_goals_table.php`, `backend/app/Modules/Goals/*`, `frontend/src/features/goals/*`
**Estimated scope:** Medium (4 files)

### Task 13: Reminder System (FR-010)
**Description:** Membuat migrasi `reminders` polimorfik (Task, Deadline, Project, Milestone), CRUD reminder, serta mekanisme Laravel Scheduler + Queue Job (`ProcessDueRemindersJob`) dengan duplicate prevention (atomic lock), penanganan reminder task selesai, dan retry aman.
**Acceptance criteria:**
- [ ] Reminder terjadwal diproses tepat waktu sesuai zona waktu pengguna dan menghasilkan notifikasi in-app.
- [ ] Reminder yang sama tidak pernah diproses/dikirim dua kali meskipun scheduler berjalan berulang.
- [ ] Reminder pada task yang sudah selesai otomatis dibatalkan/tidak dikirim ulang.
**Verification:**
- [ ] Tests pass: `ReminderDispatchTest` (PHPUnit — termasuk uji idempotensi)
**Dependencies:** Task 6, Task 8
**Files likely touched:** `backend/database/migrations/*_create_reminders_table.php`, `backend/app/Modules/Reminders/*`, `backend/routes/console.php`
**Estimated scope:** Medium (4 files)

### Task 14: Notification Center (FR-011)
**Description:** Membuat migrasi `notifications`, API & UI Notification Center (dropdown di Topbar + halaman penuh Notifications), badge unread count, mark as read, mark all as read, filter tipe notifikasi, dan navigasi langsung ke Task/Project terkait.
**Acceptance criteria:**
- [ ] Notifikasi dari Reminder, Upcoming Deadline, Overdue Task, dan Milestone tampil di Notification Center.
- [ ] Unread count berkurang real-time saat notifikasi dibaca atau "Tandai semua dibaca".
**Verification:**
- [ ] Tests pass: `NotificationTest` (PHPUnit) + `NotificationsPage.test.tsx` (Vitest)
**Dependencies:** Task 13
**Files likely touched:** `backend/database/migrations/*_create_notifications_table.php`, `backend/app/Modules/Notifications/*`, `frontend/src/features/notifications/*`
**Estimated scope:** Medium (4 files)

### Checkpoint 3: Productivity Modules
- [ ] Alur Ideas -> Convert, Goals -> Milestones, dan Reminder -> Scheduler -> Notification Center lulus test

---

## Phase 4: Monitoring, Search, Archive & QA Preflight

### Task 15: Reports & Analytics (FR-012)
**Description:** Membangun modul laporan produktivitas (Daily, Weekly, Monthly, Task Completion, Overdue, Project Progress, Category Distribution, Goal Achievement) dengan filter Date Range, Category, Project, Status, dan Priority, visualisasi Recharts, serta export **PDF** dan **Excel**.
**Acceptance criteria:**
- [ ] Semua filter diterapkan konsisten ke seluruh metrik dan grafik.
- [ ] Export PDF dan Excel menghasilkan file valid berisi data sesuai filter aktif.
**Verification:**
- [ ] Tests pass: `ReportTest` (PHPUnit — termasuk export PDF & Excel) + `ReportsPage.test.tsx` (Vitest)
**Dependencies:** Task 9, Task 12
**Files likely touched:** `backend/app/Modules/Reports/*`, `frontend/src/features/reports/*`
**Estimated scope:** Medium (5 files)

### Task 16: Global Search (FR-014) & Archive Management (FR-013)
**Description:** Mengimplementasikan Global Search lintas entitas (Tasks, Projects, Categories, Ideas, Goals, Notes) dengan filter tipe, saran pencarian, dan recent searches; serta halaman Archive Management (view, search, restore, bulk archive, dan permanent delete dengan dialog konfirmasi tambahan).
**Acceptance criteria:**
- [ ] Global Search menemukan entitas berdasarkan judul maupun deskripsi dan membuka detail terkait.
- [ ] Data yang diarsipkan tidak masuk hitungan aktif, dapat dipulihkan utuh, dan hapus permanen wajib konfirmasi ganda.
**Verification:**
- [ ] Tests pass: `GlobalSearchTest` & `ArchiveTest` (PHPUnit) + `archive-search.spec.ts` (Playwright)
**Dependencies:** Task 6, Task 8, Task 11, Task 12
**Files likely touched:** `backend/app/Modules/Search/*`, `backend/app/Modules/Archive/*`, `frontend/src/features/search/*`, `frontend/src/features/archive/*`
**Estimated scope:** Medium (5 files)

### Task 17: E2E Regression Suite, Responsive & Security Audit
**Description:** Menjalankan pengujian Playwright menyeluruh (desktop & mobile viewport) untuk seluruh 16 Global Acceptance Criteria PRD, audit keamanan (`vibe-security` / OWASP: CSRF, XSS, SQLi, auth middleware, upload validation, no leaked secrets), dan pengecekan performa query (eager loading, pagination, index).
**Acceptance criteria:**
- [ ] Seluruh 16 Global Acceptance Criteria (PRD 13.2) lulus E2E tanpa console error.
- [ ] Tidak ada temuan keamanan kritis/tinggi.
**Verification:**
- [ ] Tests pass: Full PHPUnit + Full Vitest + Full Playwright E2E
**Dependencies:** Task 15, Task 16
**Files likely touched:** `frontend/e2e/*`, `backend/tests/Feature/*`
**Estimated scope:** Medium (4 files)

### Task 18: Dokumentasi, Changelog & Sinkronisasi Obsidian
**Description:** Menyusun `README.md` (panduan menjalankan Docker, queue, scheduler, backup/restore), `CHANGELOG.md` v1.0, serta memperbarui catatan proyek dan log harian di Obsidian (`D:\Catatan-Dev`).
**Acceptance criteria:**
- [ ] Dokumentasi setup & operasional lengkap.
- [ ] Memori proyek `D:\Catatan-Dev\01 - Projects\Tuntasin.md` dan Daily Note terbarui.
**Verification:**
- [ ] Manual check: Seluruh tautan dan perintah di README terverifikasi.
**Dependencies:** Task 17
**Files likely touched:** `README.md`, `CHANGELOG.md`, `D:\Catatan-Dev\01 - Projects\Tuntasin.md`
**Estimated scope:** Small (3 files)

### Checkpoint 4: MVP Ready (Tuntasin v1.0)
- [ ] Semua test hijau (`PASS`)
- [ ] Siap rilis / deployment
