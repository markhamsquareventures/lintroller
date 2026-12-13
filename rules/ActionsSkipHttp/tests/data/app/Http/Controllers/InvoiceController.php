<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class InvoiceController
{
    public function store(Request $request): mixed
    {
        Gate::authorize('create', 1);
        $this->authorize('create');

        return request('name');
    }
}
