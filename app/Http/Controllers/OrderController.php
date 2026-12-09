<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    // Listar todas las órdenes del usuario autenticado
    public function index(Request $request)
    {
        $orders = $request->user()
            ->orders()
            ->with('items.product')
            ->latest()
            ->get();

        return response()->json($orders, 200);
    }

    // Crear una nueva orden de compra y descontar stock
    public function store(Request $request)
    {
        $data = $request->validate([
            'shipping_address' => 'required|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        return DB::transaction(function () use ($request, $data) {
            $total = 0;
            $orderItemsData = [];

            foreach ($data['items'] as $item) {
                $product = Product::lockForUpdate()->find($item['product_id']);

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
                'status' => 'pending',
                'shipping_address' => $data['shipping_address'],
            ]);

            $order->items()->createMany($orderItemsData);

            return response()->json($order->load('items.product'), 201);
        });
    }

    // Ver el detalle de una orden específica
    public function show(Request $request, Order $order)
    {
        if ($order->user_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado para ver esta orden'], 403);
        }

        return response()->json($order->load('items.product'), 200);
    }

    // Actualizar el estado de una orden (ej. paid, shipped, cancelled)
    public function update(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => 'required|in:pending,paid,shipped,cancelled',
        ]);

        return DB::transaction(function () use ($order, $data) {
            // Si la orden se cancela y no estaba cancelada antes, devolver el stock
            if ($data['status'] === 'cancelled' && $order->status !== 'cancelled') {
                foreach ($order->items as $item) {
                    $item->product()->increment('stock', $item['quantity']);
                }
            }

            $order->update(['status' => $data['status']]);

            return response()->json($order->load('items.product'), 200);
        });
    }
}