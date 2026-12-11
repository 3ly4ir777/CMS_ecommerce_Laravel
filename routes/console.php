<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('cms:promote-admin {email}', function (string $email): int {
    $user = User::where('email', $email)->first();

    if ($user === null) {
        $this->error('No existe una cuenta con ese correo.');

        return 1;
    }

    $user->is_admin = true;
    $user->save();

    $this->info('La cuenta ya tiene acceso administrativo.');

    return 0;
})->purpose('Conceder acceso al panel a una cuenta existente');
