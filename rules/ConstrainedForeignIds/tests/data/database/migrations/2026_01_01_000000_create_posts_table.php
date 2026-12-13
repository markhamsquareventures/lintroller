<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id');
            $table->foreignId('team_id')->nullable();
            $table->foreignIdFor(User::class);
            $table->foreignUuid('owner_id');
            $table->foreignUlid('editor_id');
            $table->unsignedBigInteger('author_id');
            $table->bigInteger('reviewer_id')->nullable();
            $table->integer('section_id');
            $table->unsignedInteger('category_id');
            $table->uuid('parent_id');
            $table->ulid('source_id');
            $table->foreignId('ok_id')->constrained();
            $table->foreignId('ok_two_id')->nullable()->constrained('users');
            $table->foreignId('ok_three_id')->references('id')->on('users');
            $table->foreignIdFor(User::class, 'ok_four_id')->constrained();
            $table->foreignUuid('ok_five_id')->constrained('users');
            $table->unsignedBigInteger('linked_id');
            $table->foreign('linked_id')->references('id')->on('users');
            $table->uuid('linked_uuid_id');
            $table->foreign(['linked_uuid_id'])->references('id')->on('users');
            $table->unsignedInteger('legacy_id')->nullable();
            $table->unsignedBigInteger('count');
            $table->uuid('uuid');
            $table->integer('idx');
            $table->foreignId('maybe_id')?->nullable();
        });

        Schema::table('posts', function (Blueprint $table) {
            $table->unsignedBigInteger('linked_id');
            $table->unsignedBigInteger('late_id');
            $table->foreign('late_id')->references('id')->on('users');
        });
    }
};
