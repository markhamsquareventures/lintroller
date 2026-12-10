<?php

namespace Database\Seeders;

use App\Models\User;

final class UserSeeder
{
    public function run(): void
    {
        User::query()->delete();
    }
}
