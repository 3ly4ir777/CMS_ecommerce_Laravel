<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $fillable = ['code', 'percent', 'starts_at', 'ends_at', 'is_active'];

    protected function casts(): array
    {
        return [
            'percent' => 'integer',
            'starts_at' => 'datetime:Y-m-d\TH:i',
            'ends_at' => 'datetime:Y-m-d\TH:i',
            'is_active' => 'boolean',
        ];
    }

    public function isAvailable(): bool
    {
        $now = now();

        return $this->is_active
            && ($this->starts_at === null || $now->gte($this->starts_at))
            && ($this->ends_at === null || $now->lt($this->ends_at));
    }
}
