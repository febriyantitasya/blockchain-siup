<?php

namespace App\Providers;

use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Paksa asset()/url() selalu pakai domain dari APP_URL (config/env),
        // bukan menebak dari request yang masuk. Ini mencegah asset() salah
        // deteksi domain kalau ada proxy/Nginx yang meneruskan request
        // dengan header origin yang tidak sesuai domain publik sebenarnya.
        if ($appUrl = config('app.url')) {
            URL::forceRootUrl($appUrl);
            if (str_starts_with($appUrl, 'https://')) {
                URL::forceScheme('https');
            }
        }
    }
}
