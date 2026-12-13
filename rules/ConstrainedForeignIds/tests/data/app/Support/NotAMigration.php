<?php

namespace App\Support;

use Illuminate\Database\Schema\Blueprint;

final class NotAMigration
{
    public function build(Blueprint $table): void
    {
        $table->foreignId('user_id');
        $table->unsignedBigInteger('team_id');
    }
}
