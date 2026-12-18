<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    // Listar todas las órdenes del usuario autenticado
    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()
            ->orders()
            ->with('items.product')
            ->latest()
            ->get();

        return response()->json($orders, 200);
    }

    // Crear una nueva orden de compra y descontar stock
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'shipping_address' => 'required|string|max:500',
            'coupon_code' => 'nullable|string|max:40',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        return DB::transaction(function () use ($request, $data) {
            $code = strtoupper(trim($data['coupon_code'] ?? ''));
            $coupon = $code === '' ? null : Coupon::where('code', $code)->first();
            if ($code !== '' && ! $coupon?->isAvailable()) {
                throw ValidationException::withMessages([
                    'coupon_code' => 'El cupón no existe o no está vigente.',
                ]);
            }

            $order = Order::create([
                'user_id' => $request->user()->id,
                'total' => 0,
                'status' => OrderStatus::Pending,
                'shipping_address' => $data['shipping_address'],
                'coupon_code' => $coupon?->code,
                'coupon_percent' => $coupon->percent ?? 0,
            ]);

            foreach ($request->collect('items')->sortBy('product_id') as $item) {
                $product = Product::whereKey($item['product_id'])->lockForUpdate()->firstOrFail();
                abort_unless($product->is_active, 422, "El producto {$product->name} no está disponible.");
                abort_if($product->stock < $item['quantity'], 422, "Stock insuficiente para el producto: {$product->name}");

                $previous = $product->stock;
                $product->decrement('stock', $item['quantity']);
                $product->recordStockMovement($previous, 'order_created', $order->id);
                $order->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $item['quantity'],
                    'unit_price' => $product->price,
                ]);
            }

            $order->recalculateTotal();

            return response()->json($order->load('items.product'), 201);
        }, 3);
    }

    // Ver el detalle de una orden específica
    public function show(Request $request, Order $order): JsonResponse
    {
        if ($order->user_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado para ver esta orden'], 403);
        }

        return response()->json($order->load('items.product'), 200);
    }

    public function update(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::enum(OrderStatus::class)],
        ]);

        $updated = $order->transitionTo(OrderStatus::from($data['status']));

        return response()->json($updated->load('items.product'));
    }
}
