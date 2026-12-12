# Changelog — Tuntasin

Semua perubahan penting pada proyek **Tuntasin** dicatat di dokumen ini.

## [1.0.0] — 2026-12-09 (MVP Release)

### Phase 1 — Foundation & Environment
- Setup Docker Compose (`app`, `nginx`, `mysql`, `queue`, `scheduler`) dan Laravel 12 Modular Monolith + Sanctum SPA Auth.
- Setup Frontend React + TypeScript + Vite + Tailwind CSS 4 dengan identitas visual Violet/Lavender (Light & Dark Mode).
- Implementasi Single-User Authentication (`FR-001`) dengan rate limiting, tanpa registrasi publik, serta halaman Login, Profile, dan Settings (`FR-015`, default `Asia/Makassar`, `id`, `DD/MM/YYYY`, `24h`).

### Phase 2 — Core Modules
- **Category Management (`FR-006`):** 7 kategori default, CRUD warna/ikon, arsip, dan safe delete/reassign.
- **Task & Subtask Management (`FR-003`, `FR-004`):** CRUD tugas, derived `is_overdue`, view All/My Day/Upcoming/Overdue/Completed/Inbox, duplicate, archive, subtugas 1 tingkat, dan upload lampiran aman.
- **Project Management & Milestones (`FR-005`):** CRUD proyek, auto progress % dari tugas aktif, milestones, timeline, dan archive tanpa menghapus riwayat tugas.
- **Dashboard (`FR-002`) & Activity Logs (`FR-016`):** 6 KPI live, grafik produktivitas 7 hari (Recharts), dan log aktivitas immutable.
- **Calendar & Timeline (`FR-007`):** FullCalendar v7 (Month/Week/Day/Agenda) dengan pembeda visual Task, Milestone, dan Reminder serta Quick Create Task.

### Phase 3 — Productivity Modules
- **Ideas & Notes (`FR-008`):** CRUD ide tanpa deadline, tag, pencarian, serta fitur *Convert to Task* dan *Convert to Project* tanpa menghapus sumber.
- **Goals & Milestones (`FR-009`):** Target jangka pendek & panjang, milestone dengan progres otomatis, dan relasi proyek.
- **Reminder System (`FR-010`):** Pengingat polimorfik via Laravel Scheduler + Queue dengan atomic lock & `dedupe_key` (pencegahan duplikat) serta auto-cancel saat tugas selesai.
- **Notification Center (`FR-011`):** Topbar `NotificationBell` dengan live unread badge + dropdown, halaman penuh Notifications & Reminders, filter tipe, mark read/all read, dan deep link.

### Phase 4 — Monitoring, Search, Archive & Security Hardening
- **Reports & Analytics (`FR-012`):** Laporan Daily/Weekly/Monthly, distribusi kategori, progres proyek, pencapaian target, daftar overdue, serta **Export PDF** (`barryvdh/laravel-dompdf`) dan **Export Excel** (`openspout/openspout`).
- **Global Search (`FR-014`):** Pencarian lintas entitas (Tasks, Projects, Categories, Ideas, Goals) via modal `Ctrl+K` dengan filter tipe dan recent searches.
- **Archive Management (`FR-013`):** View arsip, filter, pencarian, bulk archive, restore utuh, dan permanent delete dengan konfirmasi ganda (`HAPUS`).
- **Security Hardening:** Penambahan HTTP security headers di Nginx (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) dan sanitasi nama file serta deteksi MIME sisi server pada upload lampiran.
