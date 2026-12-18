<?php

use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ClientsController;
use App\Http\Controllers\OperationsController;
use App\Http\Controllers\ProductController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::get('/dashboard', fn () => redirect()->route(
    request()->user()->can('manage-cms') ? 'cms.index' : 'home',
))->middleware('auth')->name('dashboard');

require __DIR__.'/settings.php';

// Rutas de EliasCms
Route::prefix('cms')->name('cms.')->middleware(['auth', 'can:manage-cms'])->group(function () {
    Route::get('/', [ProductController::class, 'index'])->name('index');

    Route::get('/operaciones', [OperationsController::class, 'index'])->name('operations.index');
    Route::put('/pedidos/{order}', [OperationsController::class, 'updateOrder'])->name('orders.update');
    Route::post('/cupones', [OperationsController::class, 'storeCoupon'])->name('coupons.store');
    Route::put('/cupones/{coupon}', [OperationsController::class, 'updateCoupon'])->name('coupons.update');

    // Productos
    Route::post('/productos', [ProductController::class, 'store'])->name('products.store');
    Route::put('/productos/{product}', [ProductController::class, 'update'])->name('products.update');
    Route::delete('/productos/{product}', [ProductController::class, 'destroy'])->name('products.destroy');

    // Categorías
    Route::post('/categorias', [CategoryController::class, 'store'])->name('categories.store');
    Route::put('/categorias/{category}', [CategoryController::class, 'update'])->name('categories.update');
    Route::delete('/categorias/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');

    // Clientes
    Route::post('/clientes', [ClientsController::class, 'store'])->name('clients.store');
    Route::put('/clientes/{client}', [ClientsController::class, 'update'])->name('clients.update');
    Route::delete('/clientes/{client}', [ClientsController::class, 'destroy'])->name('clients.destroy');
});
