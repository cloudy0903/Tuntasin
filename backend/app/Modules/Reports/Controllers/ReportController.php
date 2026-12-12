<?php

namespace App\Modules\Reports\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Reports\Services\ReportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

class ReportController extends Controller
{
    public function __construct(private readonly ReportService $reportService) {}

    public function overview(Request $request): JsonResponse
    {
        $report = $this->reportService->build($request->user(), $this->extractFilters($request));

        return response()->json($report);
    }

    public function exportPdf(Request $request): Response
    {
        $report = $this->reportService->build($request->user(), $this->extractFilters($request));
        $filename = 'tuntasin-laporan-'.now()->format('Y-m-d').'.pdf';

        $pdf = Pdf::loadView('reports.productivity', [
            'user' => $request->user(),
            'report' => $report,
            'generatedAt' => now()->setTimezone($report['filters']['timezone'])->format('d/m/Y H:i'),
        ])->setPaper('a4', 'portrait');

        return $pdf->download($filename);
    }

    public function exportExcel(Request $request): BinaryFileResponse
    {
        $report = $this->reportService->build($request->user(), $this->extractFilters($request));
        $filename = 'tuntasin-laporan-'.now()->format('Y-m-d').'.xlsx';
        $tempPath = tempnam(sys_get_temp_dir(), 'tuntasin_xlsx_');
        $xlsxPath = $tempPath.'.xlsx';
        @unlink($tempPath);

        $writer = new Writer;
        $writer->openToFile($xlsxPath);

        // Sheet 1: Ringkasan & Daftar Tugas
        $sheet1 = $writer->getCurrentSheet();
        $sheet1->setName('Ringkasan & Tugas');

        $writer->addRow(Row::fromValues(['Laporan Produktivitas Tuntasin']));
        $writer->addRow(Row::fromValues([
            'Rentang Tanggal',
            "{$report['filters']['date_from']} s/d {$report['filters']['date_to']}",
            'Periode',
            strtoupper($report['filters']['period']),
        ]));
        $writer->addRow(Row::fromValues([]));
        $writer->addRow(Row::fromValues([
            'Total Tugas',
            'Tugas Selesai',
            'Tingkat Penyelesaian (%)',
            'Tugas Overdue',
            'Proyek Aktif',
            'Target Selesai',
        ]));
        $writer->addRow(Row::fromValues([
            $report['summary']['total_tasks'],
            $report['summary']['completed_tasks'],
            $report['summary']['completion_rate'],
            $report['summary']['overdue_tasks'],
            $report['summary']['active_projects'],
            $report['summary']['completed_goals'],
        ]));
        $writer->addRow(Row::fromValues([]));
        $writer->addRow(Row::fromValues(['Judul Tugas', 'Status', 'Prioritas', 'Kategori', 'Proyek', 'Deadline', 'Overdue']));

        foreach ($report['tasks'] as $task) {
            $writer->addRow(Row::fromValues([
                $task['title'],
                $task['status'],
                $task['priority'],
                $task['category'],
                $task['project'],
                $task['due_date'],
                $task['is_overdue'] ? 'Ya' : 'Tidak',
            ]));
        }

        // Sheet 2: Progres Proyek
        $sheet2 = $writer->addNewSheetAndMakeItCurrent();
        $sheet2->setName('Progres Proyek');
        $writer->addRow(Row::fromValues(['Nama Proyek', 'Status', 'Prioritas', 'Progres (%)', 'Tugas Selesai', 'Total Tugas', 'Target Selesai']));

        foreach ($report['project_progress'] as $proj) {
            $writer->addRow(Row::fromValues([
                $proj['name'],
                $proj['status'],
                $proj['priority'],
                $proj['progress'],
                $proj['completed_tasks_count'],
                $proj['active_tasks_count'],
                $proj['target_completion_date'] ?? '-',
            ]));
        }

        // Sheet 3: Pencapaian Target
        $sheet3 = $writer->addNewSheetAndMakeItCurrent();
        $sheet3->setName('Pencapaian Target');
        $writer->addRow(Row::fromValues(['Judul Target', 'Tipe', 'Status', 'Progres (%)', 'Tanggal Target']));

        foreach ($report['goal_achievement'] as $goal) {
            $writer->addRow(Row::fromValues([
                $goal['title'],
                $goal['goal_type'],
                $goal['status'],
                $goal['progress'],
                $goal['target_date'] ?? '-',
            ]));
        }

        $writer->close();

        return response()->download(
            $xlsxPath,
            $filename,
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
        )->deleteFileAfterSend(true);
    }

    /**
     * @return array<string, mixed>
     */
    private function extractFilters(Request $request): array
    {
        return $request->only([
            'period',
            'date_from',
            'date_to',
            'category_id',
            'project_id',
            'status',
            'priority',
        ]);
    }
}
