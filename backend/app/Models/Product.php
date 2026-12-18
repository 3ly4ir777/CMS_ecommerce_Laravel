<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;

class Product extends Model
{
    // use HasUlids;

    // protected $fillable = ['name', 'description', 'price', 'stock', 'category', 'attributes'];

    // protected function casts(): array
    // {
    //     return [
    //         'attributes' => 'array',
    //         'price' => 'decimal:2',
    //     ];
    // }

    protected $fillable = [
        'category_id',
        'name',
        'description',
        'price',
        'stock',
        'image_url',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'stock' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function recordStockMovement(int $previous, string $reason, ?int $orderId = null, ?int $balance = null): void
    {
        $balance ??= $this->stock;
        if ($balance === $previous) {
            return;
        }

        DB::table('stock_movements')->insert([
            'product_id' => $this->id,
            'product_name' => $this->name,
            'order_id' => $orderId,
            'change' => $balance - $previous,
            'balance' => $balance,
            'reason' => $reason,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
