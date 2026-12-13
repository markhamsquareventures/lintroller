<?php

namespace App\Support;

use Illuminate\Database\Schema\Blueprint;

final class NotAMigration
{
    public function build(Blueprint $table): void
    {
        $table->float('weight');
        $table->decimal('total', 10, 2);
    }
}
