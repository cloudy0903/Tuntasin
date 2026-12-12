<?php

namespace App\Modules\Settings\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Settings\Requests\UpdateSettingsRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'settings' => $request->user()->getOrCreateSettings(),
        ]);
    }

    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        $settings = $request->user()->getOrCreateSettings();
        $validated = $request->validated();

        if (isset($validated['notification_preferences'])) {
            $validated['notification_preferences'] = array_merge(
                $settings->notification_preferences ?? [],
                $validated['notification_preferences']
            );
        }

        if (isset($validated['reminder_defaults'])) {
            $validated['reminder_defaults'] = array_merge(
                $settings->reminder_defaults ?? [],
                $validated['reminder_defaults']
            );
        }

        $settings->update($validated);

        return response()->json([
            'message' => 'Pengaturan berhasil disimpan.',
            'settings' => $settings->fresh(),
        ]);
    }
}
