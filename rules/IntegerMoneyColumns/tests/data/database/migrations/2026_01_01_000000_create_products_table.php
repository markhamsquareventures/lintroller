<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $column = 'price';

        Schema::create('products', function (Blueprint $table) use ($column) {
            $table->id();
            $table->float('weight');
            $table->double('price');
            $table->decimal('total', 10, 2)->nullable();
            $table->integer('price_cents');
            $table->string('name');
            $table->unsignedBigInteger('amount_cents');
            $table->decimal('latitude', 9, 6);
            $table->decimal('unit_price', 10, 2);
            $table->float('Shipping_Fee');
            $table->decimal($column);
            $table->timestamps();
        });

        Schema::table('products', function (Blueprint $table) {
            $table->decimal('tax')?->default(0);
        });
    }
};
