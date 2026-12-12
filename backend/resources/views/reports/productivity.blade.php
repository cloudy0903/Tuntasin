<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Produktivitas Tuntasin</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1f2937; margin: 20px; }
        h1 { font-size: 18px; color: #5b21b6; margin: 0 0 4px 0; }
        h2 { font-size: 13px; color: #374151; margin: 18px 0 8px 0; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
        .meta { color: #6b7280; font-size: 10px; margin-bottom: 14px; }
        .kpi-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        .kpi-table td { border: 1px solid #e5e7eb; padding: 8px; text-align: center; background: #faf5ff; }
        .kpi-val { font-size: 16px; font-weight: bold; color: #5b21b6; }
        .kpi-lbl { font-size: 9px; color: #6b7280; text-transform: uppercase; }
        table.data { width: 100%; border-collapse: collapse; margin-top: 6px; }
        table.data th, table.data td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; }
        table.data th { background: #f3f4f6; font-size: 10px; color: #374151; }
    </style>
</head>
<body>
    <h1>Laporan Produktivitas — Tuntasin</h1>
    <div class="meta">
        Pemilik: {{ $user->name }} | Rentang: {{ $report['filters']['date_from'] }} s/d {{ $report['filters']['date_to'] }}
        | Dicetak: {{ $generatedAt }} ({{ $report['filters']['timezone'] }})
    </div>

    <table class="kpi-table">
        <tr>
            <td>
                <div class="kpi-val">{{ $report['summary']['total_tasks'] }}</div>
                <div class="kpi-lbl">Total Tugas</div>
            </td>
            <td>
                <div class="kpi-val">{{ $report['summary']['completed_tasks'] }}</div>
                <div class="kpi-lbl">Tugas Selesai</div>
            </td>
            <td>
                <div class="kpi-val">{{ $report['summary']['completion_rate'] }}%</div>
                <div class="kpi-lbl">Penyelesaian</div>
            </td>
            <td>
                <div class="kpi-val">{{ $report['summary']['overdue_tasks'] }}</div>
                <div class="kpi-lbl">Overdue</div>
            </td>
            <td>
                <div class="kpi-val">{{ $report['summary']['active_projects'] }}</div>
                <div class="kpi-lbl">Proyek Aktif</div>
            </td>
            <td>
                <div class="kpi-val">{{ $report['summary']['avg_goal_progress'] }}%</div>
                <div class="kpi-lbl">Rata-rata Target</div>
            </td>
        </tr>
    </table>

    <h2>Daftar Tugas Terfilter ({{ count($report['tasks']) }})</h2>
    <table class="data">
        <thead>
            <tr>
                <th>Judul</th>
                <th>Status</th>
                <th>Prioritas</th>
                <th>Kategori</th>
                <th>Proyek</th>
                <th>Deadline</th>
            </tr>
        </thead>
        <tbody>
            @forelse($report['tasks'] as $task)
                <tr>
                    <td>{{ $task['title'] }}</td>
                    <td>{{ $task['status'] }}</td>
                    <td>{{ $task['priority'] }}</td>
                    <td>{{ $task['category'] }}</td>
                    <td>{{ $task['project'] }}</td>
                    <td>{{ $task['due_date'] }}</td>
                </tr>
            @empty
                <tr><td colspan="6">Tidak ada tugas pada filter ini.</td></tr>
            @endforelse
        </tbody>
    </table>

    <h2>Progres Proyek ({{ count($report['project_progress']) }})</h2>
    <table class="data">
        <thead>
            <tr>
                <th>Proyek</th>
                <th>Status</th>
                <th>Progres</th>
                <th>Tugas Selesai</th>
                <th>Target</th>
            </tr>
        </thead>
        <tbody>
            @forelse($report['project_progress'] as $proj)
                <tr>
                    <td>{{ $proj['name'] }}</td>
                    <td>{{ $proj['status'] }}</td>
                    <td>{{ $proj['progress'] }}%</td>
                    <td>{{ $proj['completed_tasks_count'] }}/{{ $proj['active_tasks_count'] }}</td>
                    <td>{{ $proj['target_completion_date'] ?? '-' }}</td>
                </tr>
            @empty
                <tr><td colspan="5">Tidak ada proyek aktif.</td></tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>
