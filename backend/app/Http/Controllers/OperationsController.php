<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OperationsController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => 'nullable|string|max:100',
            'status' => ['nullable', Rule::enum(OrderStatus::class)],
        ]);
        $search = $filters['search'] ?? '';
        $status = $filters['status'] ?? '';
        $orders = Order::with(['user:id,name,email', 'items.product:id,name'])
            ->when($search !== '', function (Builder $query) use ($search) {
                $query->where(function (Builder $query) use ($search) {
                    if (ctype_digit($search)) {
                        $query->whereKey((int) $search);
                    }

                    $query->orWhereHas('user', function (Builder $query) use ($search) {
                        $query->whereLike('name', '%'.$search.'%')->orWhereLike('email', '%'.$search.'%');
                    });
                });
            })
            ->when($status !== '', fn (Builder $query) => $query->where('status', $status))
            ->latest()->orderByDesc('id')->paginate(20)->withQueryString();

        return Inertia::render('operations', [
            'orders' => $orders,
            'filters' => ['search' => $search, 'status' => $status],
            'transitions' => collect(OrderStatus::cases())->mapWithKeys(fn (OrderStatus $current) => [
                $current->value => array_values(array_map(
                    fn (OrderStatus $next) => $next->value,
                    array_filter(OrderStatus::cases(), $current->canTransitionTo(...)),
                )),
            ]),
            'coupons' => Coupon::latest()->orderByDesc('id')->get(),
            'lowStock' => Product::where('is_active', true)->where('stock', '<=', 5)->orderBy('stock')->get(['id', 'name', 'stock']),
            'movements' => DB::table('stock_movements')->orderByDesc('id')->limit(50)->get(),
            'timezone' => config('app.timezone'),
        ]);
    }

    public function updateOrder(Request $request, Order $order): RedirectResponse
    {
        $data = $request->validate(['status' => ['required', Rule::enum(OrderStatus::class)]]);
        $order->transitionTo(OrderStatus::from($data['status']));

        return back();
    }

    public function storeCoupon(Request $request): RedirectResponse
    {
        Coupon::create($this->couponData($request));

        return back();
    }

    public function updateCoupon(Request $request, Coupon $coupon): RedirectResponse
    {
        $coupon->update($this->couponData($request, $coupon));

        return back();
    }

    /** @return array<string, mixed> */
    private function couponData(Request $request, ?Coupon $coupon = null): array
    {
        $request->merge(['code' => strtoupper($request->string('code')->trim()->value())]);
        $unique = Rule::unique('coupons', 'code');
        if ($coupon !== null) {
            $unique->ignore($coupon);
        }

        return $request->validate([
            'code' => ['required', 'string', 'max:40', 'regex:/^[A-Z0-9_-]+$/', $unique],
            'percent' => 'required|integer|between:1,100',
            'starts_at' => 'nullable|date_format:Y-m-d\TH:i',
            'ends_at' => ['nullable', 'date_format:Y-m-d\TH:i', Rule::when($request->filled('starts_at'), 'after:starts_at')],
            'is_active' => 'required|boolean',
        ]);
    }
}
