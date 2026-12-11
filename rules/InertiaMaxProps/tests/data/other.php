<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\View\Factory;

final class ViewController
{
    public function index(Factory $view): void
    {
        $view->make('home', ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => 6]);
    }
}
