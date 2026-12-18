<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class ProductController extends Controller
{
    public function index(): InertiaResponse
    {
        return Inertia::render('dashboard', [
            'products' => Product::with('category')->latest()->get(),
            'categories' => Category::withCount('products')->get(),
            'clients' => User::where('is_admin', false)->withCount('orders')->latest()->get(),
            'stats' => [
                'total_products' => Product::count(),
                'total_stock' => Product::sum('stock'),
                'total_orders' => Order::count(),
                'pending_orders' => Order::where('status', OrderStatus::Pending->value)->count(),
                'revenue' => Order::whereIn('status', [
                    OrderStatus::Paid->value,
                    OrderStatus::Shipped->value,
                    OrderStatus::Delivered->value,
                ])->sum('total'),
            ],
        ]);
    }

    public function catalog(): JsonResponse
    {
        return response()->json(Product::with('category')->where('is_active', true)->latest()->paginate());
    }

    public function show(Product $product): JsonResponse
    {
        abort_unless($product->is_active, 404);

        return response()->json($product->load('category'));
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => 'nullable|exists:categories,id',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'stock' => 'required|integer|min:0',
            'image_url' => 'nullable|string|max:2048',
            'is_active' => 'boolean',
        ]);

        DB::transaction(function () use ($validated) {
            $product = Product::create($validated);
            $product->recordStockMovement(0, 'product_created');
        });

        return redirect()->back();
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => 'nullable|exists:categories,id',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'stock' => 'required|integer|min:0',
            'image_url' => 'nullable|string|max:2048',
            'imagen_url' => 'nullable|string|max:2048',
            'is_active' => 'boolean',
        ]);

        if (array_key_exists('imagen_url', $validated)) {
            $validated['image_url'] ??= $validated['imagen_url'];
            unset($validated['imagen_url']);
        }

        DB::transaction(function () use ($product, $validated) {
            $locked = Product::whereKey($product->getKey())->lockForUpdate()->firstOrFail();
            $previous = $locked->stock;
            $locked->update($validated);
            $locked->recordStockMovement($previous, 'manual_adjustment');
        }, 3);

        return redirect()->back();
    }

    public function destroy(Product $product): RedirectResponse
    {
        DB::transaction(function () use ($product) {
            $locked = Product::whereKey($product->getKey())->lockForUpdate()->firstOrFail();
            $locked->delete();
            $locked->recordStockMovement($locked->stock, 'product_deleted', balance: 0);
        }, 3);

        return redirect()->back();
    }
}
