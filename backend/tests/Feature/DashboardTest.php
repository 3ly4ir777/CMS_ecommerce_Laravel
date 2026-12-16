<?php

use App\Models\User;

test('guests are redirected to login from the CMS', function () {
    $this->get(route('cms.index'))->assertRedirect(route('login'));
});

test('customers cannot open the CMS or create products', function () {
    $this->actingAs(User::factory()->create());

    $this->get(route('dashboard'))->assertRedirect(route('home'));
    $this->get(route('cms.index'))->assertForbidden();
    $this->post(route('cms.products.store'))->assertForbidden();
});

test('administrators can open the CMS', function () {
    $admin = User::factory()->create(['is_admin' => true]);

    $this->withoutVite();
    $this->actingAs($admin);

    $this->get(route('dashboard'))->assertRedirect(route('cms.index'));
    $this->get(route('cms.index'))->assertOk();
});
