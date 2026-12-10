<?php

namespace App\Http\Controllers;

use App\Models\User;
use Inertia\Inertia;
use Inertia\ResponseFactory;

final class RenderController
{
    /** @param array<string, mixed> $unknown */
    public function index(User $user, ResponseFactory $inertia, array $unknown, bool $admin): void
    {
        Inertia::render('Users/Show', ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => 6]);
        inertia('Users/Show', ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => Inertia::defer(fn () => 6)]);
        $inertia->render('Users/Show', ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => Inertia::optional(fn () => 6)]);

        $props = ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => 6, 'g' => 7];
        Inertia::render('Users/Show', $props);

        $maybe = $admin ? ['a' => 1, 'b' => 2] : ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => 6];
        Inertia::render('Users/Show', $maybe);

        Inertia::render(props: ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => 6], component: 'Users/Show');

        Inertia::render('Users/Show', ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5]);
        Inertia::render('Users/Show', ['user' => $user]);
        Inertia::render('Users/Show', $unknown);
        Inertia::render('Users/Show');
        inertia();
    }
}
