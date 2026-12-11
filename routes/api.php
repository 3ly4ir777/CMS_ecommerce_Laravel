<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\OrderItemController;
use App\Http\Controllers\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// --- RUTAS PÚBLICAS (No requieren token) ---
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1,api-register');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1,api-login');

Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/categories/{category}', [CategoryController::class, 'show']);

Route::get('/products', [ProductController::class, 'catalog']);
Route::get('/products/{product}', [ProductController::class, 'show']);

// --- RUTAS PROTEGIDAS (Requieren Bearer Token de Sanctum) ---
Route::middleware('auth:sanctum')->group(function () {
    // Perfil y Logout
    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/logout', [AuthController::class, 'logout']);

    // Administración de Categorías y Productos
    Route::middleware('can:manage-cms')->group(function () {
        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{product}', [ProductController::class, 'update']);
        Route::delete('/products/{product}', [ProductController::class, 'destroy']);
    });

    // Órdenes de Compra e Ítems
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::put('/orders/{order}', [OrderController::class, 'update'])->middleware('can:manage-cms');

    Route::get('/orders/{order}/items', [OrderItemController::class, 'index']);
    Route::get('/order-items/{orderItem}', [OrderItemController::class, 'show']);
    Route::delete('/order-items/{orderItem}', [OrderItemController::class, 'destroy']);
});
