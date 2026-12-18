<?php

use App\Models\Product;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

test('owner can create a coupon and cancel a discounted order with an inventory trail', function () {
    $admin = User::factory()->create(['is_admin' => true]);
    $buyer = User::factory()->create();
    $product = Product::create(['name' => 'Cable de prueba', 'price' => '100.00', 'stock' => 6]);
    $coupon = ['code' => 'demo10', 'percent' => 10, 'starts_at' => now()->subHour()->format('Y-m-d\TH:i'), 'ends_at' => now()->addHour()->format('Y-m-d\TH:i'), 'is_active' => true];

    $this->actingAs($buyer)->post('/cms/cupones', $coupon)->assertForbidden();
    $this->actingAs($admin)->post('/cms/cupones', $coupon)->assertRedirect();
    $this->assertDatabaseHas('coupons', ['code' => 'DEMO10', 'percent' => 10]);

    Sanctum::actingAs($buyer);
    $data = [
        'shipping_address' => 'Calle de prueba',
        'items' => [['product_id' => $product->id, 'quantity' => 2]],
    ];
    $this->postJson('/api/orders', $data + ['coupon_code' => 'invalido'])->assertUnprocessable();
    expect($product->fresh()->stock)->toBe(6);
    $order = $this->postJson('/api/orders', $data + ['coupon_code' => 'demo10'])
        ->assertCreated()->assertJsonPath('discount', '20.00')->assertJsonPath('total', '180.00');
    $id = $order->json('id');
    $this->assertDatabaseHas('stock_movements', ['order_id' => $id, 'change' => -2, 'balance' => 4]);

    $this->actingAs($admin, 'web');
    $this->withoutVite()->get('/cms/operaciones?search='.$id)->assertOk();
    $this->put("/cms/pedidos/{$id}", ['status' => 'cancelled'])->assertRedirect();
    $this->put("/cms/pedidos/{$id}", ['status' => 'cancelled'])->assertRedirect();
    expect($product->fresh()->stock)->toBe(6);
    $this->assertDatabaseCount('stock_movements', 2);
    $this->assertDatabaseHas('stock_movements', ['order_id' => $id, 'change' => 2, 'balance' => 6]);
});
