<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderItemController extends Controller
{
    // Listar los ítems de una orden específica
    public function index(Request $request, Order $order)
    {
        if ($order->user_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        return response()->json($order->items()->with('product')->get(), 200);
    }

    // Ver el detalle de un ítem específico
    public function show(Request $request, OrderItem $orderItem)
    {
        if ($orderItem->order->user_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        return response()->json($orderItem->load(['product', 'order']), 200);
    }

    // Eliminar un ítem de una orden pendiente, devolver stock y recalcular total
    public function destroy(Request $request, OrderItem $orderItem)
    {
        $order = $orderItem->order;

        if ($order->user_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        if ($order->status !== 'pending') {
            return response()->json(['message' => 'Solo se pueden modificar órdenes pendientes'], 422);
        }

        return DB::transaction(function () use ($order, $orderItem) {
            // Devolver stock al producto
            $orderItem->product()->increment('stock', $orderItem->quantity);

            // Eliminar el ítem
            $orderItem->delete();

            // Recalcular el total de la orden
            $newTotal = $order->items()->sum(DB::raw('quantity * unit_price'));
            $order->update(['total' => $newTotal]);

            return response()->json([
                'message' => 'Artículo eliminado de la orden',
                'order' => $order->load('items.product'),
            ], 200);
        });
    }
}