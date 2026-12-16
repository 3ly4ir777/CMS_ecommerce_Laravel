<?php

use App\Models\User;

test('api login issues a bearer token and logout revokes only that token', function () {
    $user = User::factory()->create();
    $otherToken = $user->createToken('Otro dispositivo');

    $login = $this->postJson('/api/login', [
        'email' => $user->email,
        'password' => 'password',
        'device_name' => 'Pruebas',
    ])->assertOk()->assertJsonPath('token_type', 'Bearer')->assertJsonStructure(['token', 'expires_at']);

    $headers = ['Authorization' => 'Bearer '.$login->json('token')];
    $this->getJson('/api/user', $headers)->assertOk()->assertJsonPath('id', $user->id);

    app('auth')->forgetGuards();
    $this->postJson('/api/logout', [], $headers)->assertNoContent();

    app('auth')->forgetGuards();
    $this->getJson('/api/user', $headers)->assertUnauthorized();

    app('auth')->forgetGuards();
    $this->getJson('/api/user', ['Authorization' => 'Bearer '.$otherToken->plainTextToken])->assertOk();
});

test('api login does not issue tokens for invalid credentials or missing two-factor codes', function () {
    $user = User::factory()->withTwoFactor()->create();

    $this->postJson('/api/login', [
        'email' => $user->email,
        'password' => 'incorrecta',
    ])->assertUnprocessable()->assertJsonValidationErrors('email');

    $this->postJson('/api/login', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertUnprocessable()->assertJsonValidationErrors('code');

    expect($user->tokens()->count())->toBe(0);
});
