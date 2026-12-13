<?php

namespace App\Support;

use Illuminate\Database\Schema\Blueprint;

final class NotAMigration
{
    public function build(Blueprint $table): void
    {
        $table->boolean('is_published');
    }
}
