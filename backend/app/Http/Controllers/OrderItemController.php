<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderItemController extends Controller
{
    // Listar los ítems de una orden específica
    public function index(Request $request, Order $order): JsonResponse
    {
        if ($order->user_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        return response()->json($order->items()->with('product')->get(), 200);
    }

    // Ver el detalle de un ítem específico
    public function show(Request $request, OrderItem $orderItem): JsonResponse
    {
        if ($orderItem->order?->user_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        return response()->json($orderItem->load(['product', 'order']), 200);
    }

    // Eliminar un ítem de una orden pendiente, devolver stock y recalcular total
    public function destroy(Request $request, OrderItem $orderItem): JsonResponse
    {
        return DB::transaction(function () use ($request, $orderItem) {
            $order = Order::query()->lockForUpdate()->findOrFail($orderItem->order_id);

            abort_unless($order->user_id === $request->user()->id, 403, 'No autorizado');
            abort_unless($order->status === OrderStatus::Pending, 422, 'Solo se pueden modificar órdenes pendientes');

            $item = $order->items()->whereKey($orderItem->getKey())->lockForUpdate()->firstOrFail();
            $product = $item->product()->lockForUpdate()->firstOrFail();
            $previous = $product->stock;
            $product->increment('stock', $item->quantity);
            $product->recordStockMovement($previous, 'order_item_removed', $order->id);
            $item->delete();
            $order->recalculateTotal();

            return response()->json([
                'message' => 'Artículo eliminado de la orden',
                'order' => $order->load('items.product'),
            ], 200);
        }, 3);
    }
}
