<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('products', 'image') && ! Schema::hasColumn('products', 'image_url')) {
            Schema::table('products', function (Blueprint $table) {
                $table->renameColumn('image', 'image_url');
            });
        }

        if (Schema::hasColumn('orders', 'shipping_adress') && ! Schema::hasColumn('orders', 'shipping_address')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->renameColumn('shipping_adress', 'shipping_address');
            });
        }

        Schema::table('products', function (Blueprint $table) {
            $table->string('image_url', 2048)->nullable()->change();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('shipping_address', 500)->change();
        });
    }

    public function down(): void
    {
        // Mantener las longitudes ampliadas evita truncar datos al revertir.
        Schema::table('orders', function (Blueprint $table) {
            $table->renameColumn('shipping_address', 'shipping_adress');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->renameColumn('image_url', 'image');
        });
    }
};
