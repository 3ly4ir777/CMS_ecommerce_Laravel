<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** @property OrderStatus $status */
class Order extends Model
{
    protected $fillable = [
        'user_id',
        'total',
        'status',
        'shipping_address',
        'coupon_code',
        'coupon_percent',
        'discount',
    ];

    protected function casts(): array
    {
        return [
            'total' => 'decimal:2',
            'status' => OrderStatus::class,
            'coupon_percent' => 'integer',
            'discount' => 'decimal:2',
        ];
    }

    public function recalculateTotal(): void
    {
        $subtotal = (int) round((float) $this->items()->sum(DB::raw('quantity * unit_price')) * 100);
        $discount = (int) round($subtotal * $this->coupon_percent / 100);

        $this->update([
            'discount' => $discount / 100,
            'total' => ($subtotal - $discount) / 100,
        ]);
    }

    public function transitionTo(OrderStatus $next): self
    {
        return DB::transaction(function () use ($next) {
            $order = self::whereKey($this->getKey())->lockForUpdate()->firstOrFail();
            if ($order->status === $next) {
                return $order;
            }

            if (! $order->status->canTransitionTo($next)) {
                throw ValidationException::withMessages(['status' => 'El cambio de estado no está permitido.']);
            }

            if ($next === OrderStatus::Cancelled) {
                foreach ($order->items()->orderBy('product_id')->lockForUpdate()->get() as $item) {
                    $product = $item->product()->lockForUpdate()->firstOrFail();
                    $previous = $product->stock;
                    $product->increment('stock', $item->quantity);
                    $product->recordStockMovement($previous, 'order_cancelled', $order->id);
                }
            }

            $order->update(['status' => $next]);

            return $order;
        }, 3);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<OrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}
