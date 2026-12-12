<?php

namespace App\Modules\Notifications\Controllers;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = AppNotification::query()
            ->where('user_id', $user->id);

        if ($request->filled('type') && $request->string('type')->toString() !== 'all') {
            $query->where('type', $request->string('type')->toString());
        }

        if ($request->boolean('unread_only', false)) {
            $query->unread();
        }

        $limit = min(max($request->integer('limit', 50), 1), 100);
        $notifications = $query->latest('created_at')->limit($limit)->get();
        $unreadCount = AppNotification::where('user_id', $user->id)->unread()->count();

        return response()->json([
            'notifications' => $notifications,
            'unread_count' => $unreadCount,
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $count = AppNotification::where('user_id', $request->user()->id)
            ->unread()
            ->count();

        return response()->json(['unread_count' => $count]);
    }

    public function markAsRead(Request $request, AppNotification $notification): JsonResponse
    {
        $this->authorizeOwner($request, $notification);

        if ($notification->read_at === null) {
            $notification->update(['read_at' => now()]);
        }

        $unreadCount = AppNotification::where('user_id', $request->user()->id)
            ->unread()
            ->count();

        return response()->json([
            'message' => 'Notifikasi ditandai sudah dibaca.',
            'notification' => $notification->fresh(),
            'unread_count' => $unreadCount,
        ]);
    }

    public function markAllAsRead(Request $request): JsonResponse
    {
        AppNotification::where('user_id', $request->user()->id)
            ->unread()
            ->update(['read_at' => now()]);

        return response()->json([
            'message' => 'Semua notifikasi ditandai sudah dibaca.',
            'unread_count' => 0,
        ]);
    }

    public function destroy(Request $request, AppNotification $notification): JsonResponse
    {
        $this->authorizeOwner($request, $notification);
        $notification->delete();

        $unreadCount = AppNotification::where('user_id', $request->user()->id)
            ->unread()
            ->count();

        return response()->json([
            'message' => 'Notifikasi berhasil dihapus.',
            'unread_count' => $unreadCount,
        ]);
    }

    private function authorizeOwner(Request $request, AppNotification $notification): void
    {
        if ($notification->user_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }
    }
}
