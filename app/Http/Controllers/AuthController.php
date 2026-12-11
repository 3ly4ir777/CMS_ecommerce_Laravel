<?php

namespace App\Http\Controllers;

use App\Actions\Fortify\CreateNewUser;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;
use Laravel\Fortify\Fortify;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    public function login(Request $request, TwoFactorAuthenticationProvider $twoFactor): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string'],
            'device_name' => ['sometimes', 'required', 'string', 'max:100'],
            'code' => ['nullable', 'string', 'digits:6'],
        ]);

        $user = User::where('email', $data['email'])->first();
        $passwordHash = $user?->password ?? Hash::make(Str::random(40));

        if (! Hash::check($data['password'], $passwordHash) || $user === null) {
            throw ValidationException::withMessages([
                'email' => 'Las credenciales no coinciden con nuestros registros.',
            ]);
        }

        if ($user->hasEnabledTwoFactorAuthentication()) {
            $code = $data['code'] ?? null;

            if ($code === null || ! $twoFactor->verify(Fortify::currentEncrypter()->decrypt($user->two_factor_secret), $code)) {
                throw ValidationException::withMessages([
                    'code' => 'Ingresa un código válido de tu aplicación de autenticación.',
                ]);
            }
        }

        $expiresAt = now()->addDays(30);
        $token = $user->createToken($data['device_name'] ?? 'EliasCms API', ['*'], $expiresAt);

        return response()->json([
            'token_type' => 'Bearer',
            'token' => $token->plainTextToken,
            'expires_at' => $expiresAt->toISOString(),
        ])->header('Cache-Control', 'no-store');
    }

    public function register(Request $request, CreateNewUser $createUser): JsonResponse
    {
        $user = $createUser->create($request->only('name', 'email', 'password', 'password_confirmation'));

        return response()->json(['data' => $user->only('id', 'name', 'email')], 201);
    }

    public function logout(Request $request): Response
    {
        $token = $request->user()->currentAccessToken();

        abort_unless($token instanceof PersonalAccessToken, 401);

        $token->delete();

        return response()->noContent();
    }
}
