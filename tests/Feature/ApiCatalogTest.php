<?php

use App\Models\Category;
use App\Models\Product;

test('the public catalog returns paginated JSON and hides inactive products', function () {
    $category = Category::create(['name' => 'Libros', 'slug' => 'libros']);
    $active = Product::create([
        'category_id' => $category->id,
        'name' => 'Libro',
        'price' => '100.00',
        'is_active' => true,
    ]);
    $inactive = Product::create([
        'name' => 'Borrador',
        'price' => '200.00',
        'is_active' => false,
    ]);

    $this->getJson('/api/products')->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $active->id);
    $this->getJson("/api/products/{$active->id}")->assertOk()
        ->assertJsonPath('category.slug', 'libros');
    $this->getJson("/api/products/{$inactive->id}")->assertNotFound();
    $this->getJson('/api/categories')->assertOk()->assertJsonPath('data.0.id', $category->id);
    $this->getJson("/api/categories/{$category->id}")->assertOk()->assertJsonPath('slug', 'libros');
});
