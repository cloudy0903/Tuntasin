<?php

namespace App\Modules\Tasks\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Attachment;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttachmentController extends Controller
{
    private const ALLOWED_MIMES = 'pdf,doc,docx,xls,xlsx,csv,txt,md,png,jpg,jpeg,webp,zip';

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'attachable_type' => ['required', Rule::in(['task', 'project'])],
            'attachable_id' => ['required', 'integer'],
            'file' => ['required', 'file', 'max:10240', 'mimes:'.self::ALLOWED_MIMES],
        ], [
            'file.max' => 'Ukuran file maksimal 10 MB.',
            'file.mimes' => 'Tipe file tidak diizinkan.',
        ]);

        $modelClass = $validated['attachable_type'] === 'task' ? Task::class : Project::class;
        $entity = $modelClass::where('id', $validated['attachable_id'])
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $uploaded = $request->file('file');
        $path = $uploaded->store("attachments/{$validated['attachable_type']}/{$entity->id}", 'local');

        $safeFileName = preg_replace('/[^\w.\- ()]/u', '_', basename($uploaded->getClientOriginalName())) ?: 'attachment';

        $attachment = $entity->attachments()->create([
            'user_id' => $request->user()->id,
            'file_name' => mb_substr($safeFileName, 0, 200),
            'file_path' => $path,
            'mime_type' => $uploaded->getMimeType() ?? 'application/octet-stream',
            'file_size' => $uploaded->getSize() ?: 0,
        ]);

        return response()->json([
            'message' => 'Lampiran berhasil diunggah.',
            'attachment' => $attachment,
        ], 201);
    }

    public function download(Request $request, Attachment $attachment): StreamedResponse
    {
        abort_if($attachment->user_id !== $request->user()->id, 403);
        abort_unless(Storage::disk('local')->exists($attachment->file_path), 404);

        return Storage::disk('local')->download($attachment->file_path, $attachment->file_name);
    }

    public function destroy(Request $request, Attachment $attachment): JsonResponse
    {
        abort_if($attachment->user_id !== $request->user()->id, 403);

        Storage::disk('local')->delete($attachment->file_path);
        $attachment->delete();

        return response()->json([
            'message' => 'Lampiran berhasil dihapus.',
        ]);
    }
}
