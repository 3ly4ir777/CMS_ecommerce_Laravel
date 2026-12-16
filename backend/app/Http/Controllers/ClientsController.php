<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class ClientsController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8',
        ]);

        User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        return redirect()->back();
    }

    public function update(Request $request, User $client): RedirectResponse
    {
        abort_if($client->is_admin, 403);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email,'.$client->id,
        ]);

        $client->update($validated);

        return redirect()->back();
    }

    public function destroy(User $client): RedirectResponse
    {
        abort_if($client->is_admin, 403);

        $client->delete();

        return redirect()->back();
    }
}
