<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProductController extends Controller
{
    public function index()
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

    public function catalog()
    {
        return response()->json(Product::with('category')->where('is_active', true)->latest()->paginate());
    }

    public function show(Product $product)
    {
        abort_unless($product->is_active, 404);

        return response()->json($product->load('category'));
    }

    public function store(Request $request)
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

        Product::create($validated);

        return redirect()->back();
    }

    public function update(Request $request, Product $product)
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

        $product->update($validated);

        return redirect()->back();
    }

    public function destroy(Product $product)
    {
        $product->delete();

        return redirect()->back();
    }
}