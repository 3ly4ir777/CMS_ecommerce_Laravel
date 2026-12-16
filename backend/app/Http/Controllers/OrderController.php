<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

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
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        return DB::transaction(function () use ($request, $data) {
            $total = 0;
            $orderItemsData = [];

            foreach ($data['items'] as $item) {
                $product = Product::whereKey($item['product_id'])->lockForUpdate()->firstOrFail();

                if ($product->stock < $item['quantity']) {
                    abort(422, "Stock insuficiente para el producto: {$product->name}");
                }

                $subtotal = $product->price * $item['quantity'];
                $total += $subtotal;

                // Descontar unidades en TiDB
                $product->decrement('stock', $item['quantity']);

                $orderItemsData[] = [
                    'product_id' => $product->id,
                    'quantity' => $item['quantity'],
                    'unit_price' => $product->price,
                ];
            }

            $order = Order::create([
                'user_id' => $request->user()->id,
                'total' => $total,
                'status' => OrderStatus::Pending,
                'shipping_address' => $data['shipping_address'],
            ]);

            $order->items()->createMany($orderItemsData);

            return response()->json($order->load('items.product'), 201);
        });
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

        $next = OrderStatus::from($data['status']);

        return DB::transaction(function () use ($order, $next) {
            $lockedOrder = Order::whereKey($order->getKey())->lockForUpdate()->firstOrFail();
            $current = $lockedOrder->status;

            if ($current === $next) {
                return response()->json($lockedOrder->load('items.product'));
            }

            abort_unless($current->canTransitionTo($next), 422, 'El cambio de estado no está permitido.');

            if ($next === OrderStatus::Cancelled) {
                foreach ($lockedOrder->items()->orderBy('product_id')->lockForUpdate()->get() as $item) {
                    $item->product()->increment('stock', $item->quantity);
                }
            }

            $lockedOrder->update(['status' => $next]);

            return response()->json($lockedOrder->load('items.product'));
        }, 3);
    }
}
