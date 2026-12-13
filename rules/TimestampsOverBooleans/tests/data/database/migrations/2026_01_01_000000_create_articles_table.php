<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_published')->default(false);
            $table->boolean('has_comments');
            $table->boolean('IS_FEATURED');
            $table->boolean('enabled');
            $table->boolean('this_is_flagged');
            $table->boolean('island');
            $table->string('is_title');
            $table->timestamp('published_at')->nullable();
            $table->boolean(name: 'is_pinned');
            $table->boolean($this->column());
        });

        Schema::table('articles', function (Blueprint $table) {
            $table->boolean('is_archived')?->default(false);
        });
    }

    private function column(): string
    {
        return 'is_dynamic';
    }
};
