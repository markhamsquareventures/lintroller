<?php

namespace App\Actions;

use App\Models\User;
use Illuminate\Support\Facades\DB;

final class GoodActions
{
    public function handle(User $user, string $name, int|string $amount): void
    {
        DB::table('users')->where('id', $user->id)->update(['name' => $name]);

        $this->requestId();
        $this->rewrite($name);
        self::build();
    }

    private function requestId(): int
    {
        return 1;
    }

    private function rewrite(string $request): string
    {
        return $request;
    }

    private static function build(): void {}

    public function authorizeAmount(int $amount): bool
    {
        return $amount > 0;
    }
}
