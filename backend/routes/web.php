<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

$serveSpa = static function () {
    $spaIndex = public_path('index.html');
    if (File::exists($spaIndex)) {
        return response()->file($spaIndex);
    }

    return view('welcome');
};

Route::get('/', $serveSpa);

Route::get('/{any}', $serveSpa)
    ->where('any', '^(?!api(?:/|$)|sanctum(?:/|$)|up$).*$');
