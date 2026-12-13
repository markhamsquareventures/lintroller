<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

final class LoopReportController
{
    /** @param Collection<int, User> $users */
    public function report(Collection $users, User $owner): void
    {
        foreach ($users as $user) {
            $user->posts()->count();
            $user->posts()->where('draft', true)->get();
            Post::find(1);
            Post::where('user_id', $user->id)->first();
            $user?->posts()->exists();
            if ($user->posts()->doesntExist()) {
                Post::query()->pluck('id');
            }
        }

        for ($i = 0; $i < Post::count(); $i++) {
            Post::query()->value('title');
        }

        while (Post::query()->exists()) {
            Post::query()->sole();
        }

        do {
            Post::query()->sum('views');
        } while (Post::query()->max('views') > 10);

        $users->each(function (User $user) {
            $user->posts()->firstOrFail();
        });
        $users->map(fn (User $user) => $user->posts()->avg('views'));
        $users->filter(fn (User $user) => strlen((string) $user->posts()->min('views')) > 0);
        $users->sortBy(function (User $user) {
            foreach ([1, 2] as $page) {
                $user->posts()->paginate(page: $page);
            }

            return 1;
        });

        foreach (Post::query()->get() as $post) {
            $post->title;
        }

        foreach ($users as $user) {
            $user->posts->count();
            $user->posts->first();
            $callback = function () {
                return Post::query()->get();
            };
            $later = fn () => Post::query()->first();
            Post::query()->where('id', 1);
        }

        $owner->posts()->get();
        $users->push(User::first());
        $users->pipe(fn (Collection $all) => Post::query()->count());
        $users->when(true, fn (Collection $all) => Post::query()->count());
        $users->count();
        $users->sum('id');
        $owner->getConnection()->transaction(fn () => Post::query()->count());
    }

    /** @param list<?Builder<Post>> $queries */
    public function nullsafe(array $queries): void
    {
        foreach ($queries as $query) {
            $query?->count();
        }
    }
}
