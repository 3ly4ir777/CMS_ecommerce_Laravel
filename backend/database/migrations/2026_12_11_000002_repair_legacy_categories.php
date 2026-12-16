<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('categories', 'name')) {
            Schema::table('categories', function (Blueprint $table) {
                $table->string('name')->nullable();
            });
        }

        if (! Schema::hasColumn('categories', 'slug')) {
            Schema::table('categories', function (Blueprint $table) {
                $table->string('slug')->nullable()->unique();
            });
        }

        DB::table('categories')->where(fn ($query) => $query->whereNull('name')->orWhereNull('slug'))
            ->chunkById(100, function ($categories) {
                foreach ($categories as $category) {
                    $slug = $category->slug;
                    if ($slug === null) {
                        $slug = 'categoria-'.$category->id;
                        while (DB::table('categories')->where('slug', $slug)->exists()) {
                            $slug .= '-legacy';
                        }
                    }

                    DB::table('categories')->where('id', $category->id)->update([
                        'name' => $category->name ?? 'Categoría '.$category->id,
                        'slug' => $slug,
                    ]);
                }
            });
    }

    public function down(): void
    {
        // Los nombres y slugs reparados se conservan para no perder datos.
    }
};
