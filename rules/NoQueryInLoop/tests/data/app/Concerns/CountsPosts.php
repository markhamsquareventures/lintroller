<?php

namespace LintRoller\Rules\NoQueryInLoop\tests\data\app\Concerns;

use App\Models\User;

trait CountsPosts
{
    /** @param list<User> $users */
    public function countPosts(array $users): void
    {
        foreach ($users as $user) {
            $user->posts()->count();
        }
    }
}
