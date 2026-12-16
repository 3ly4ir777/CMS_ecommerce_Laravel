<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('status')->default('pending')->change();
        });

        foreach ([
            'pendiente' => 'pending',
            'pagada' => 'paid',
            'enviada' => 'shipped',
            'entregada' => 'delivered',
            'cancelada' => 'cancelled',
        ] as $old => $new) {
            DB::table('orders')->where('status', $old)->update(['status' => $new]);
        }
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('status')->default('pendiente')->change();
        });

        // Conservar los estados normalizados para la versión anterior de la API.
    }
};
