<?php

use App\Models\Product;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

test('cancelling an order restores remaining stock only once and keeps it closed', function () {
    $product = Product::create(['name' => 'Libro', 'price' => '100.00', 'stock' => 10]);
    $otherProduct = Product::create(['name' => 'Cuaderno', 'price' => '50.00', 'stock' => 4]);
    Sanctum::actingAs(User::factory()->create());

    $order = $this->postJson('/api/orders', [
        'shipping_address' => 'Calle principal 1',
        'items' => [
            ['product_id' => $product->id, 'quantity' => 2],
            ['product_id' => $otherProduct->id, 'quantity' => 1],
        ],
    ])->assertCreated()->assertJsonPath('status', 'pending')
        ->assertJsonPath('items.0.product.id', $product->id);
    $orderId = $order->json('id');
    $removedItemId = $order->json('items.1.id');
    $remainingItemId = $order->json('items.0.id');

    expect($product->fresh()->stock)->toBe(8);
    expect($otherProduct->fresh()->stock)->toBe(3);

    $this->deleteJson("/api/order-items/{$removedItemId}")->assertOk();
    expect($otherProduct->fresh()->stock)->toBe(4);

    Sanctum::actingAs(User::factory()->create(['is_admin' => true]));
    $this->putJson("/api/orders/{$orderId}", ['status' => 'cancelled'])
        ->assertOk()->assertJsonPath('status', 'cancelled');
    $this->putJson("/api/orders/{$orderId}", ['status' => 'cancelled'])->assertOk();
    $this->putJson("/api/orders/{$orderId}", ['status' => 'pending'])->assertUnprocessable();

    expect($product->fresh()->stock)->toBe(10);
    expect($otherProduct->fresh()->stock)->toBe(4);

    Sanctum::actingAs(User::findOrFail($order->json('user_id')));
    $this->deleteJson("/api/order-items/{$remainingItemId}")->assertUnprocessable();
    expect($product->fresh()->stock)->toBe(10);
});
