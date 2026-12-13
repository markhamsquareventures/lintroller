<?php

namespace App\Actions\Fortify;

use Illuminate\Http\Request;

final class CreateNewUser
{
    public function create(Request $request): mixed
    {
        return request('name');
    }
}
