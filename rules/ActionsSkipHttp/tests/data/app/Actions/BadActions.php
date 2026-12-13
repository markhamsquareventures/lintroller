<?php

namespace App\Actions;

use App\Http\Requests\StoreInvoiceRequest;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Request as RequestFacade;

final class BadActions
{
    public function request(Request $request): void {}

    public function formRequest(StoreInvoiceRequest $request): void {}

    public function baseFormRequest(?FormRequest $request): void {}

    public function helper(): mixed
    {
        return request('name');
    }

    public function rootHelper(): mixed
    {
        return \request()->input('name');
    }

    public function gate(): bool
    {
        return Gate::allows('update', 1);
    }

    public function facade(): mixed
    {
        return RequestFacade::input('name');
    }

    public function authorizeCall(): void
    {
        $this->authorize('update');
    }

    public function authorizeOther(object $user): void
    {
        $user->authorize('update');
    }

    public function viaClosure(): callable
    {
        return fn (Request $request) => $request->input('name');
    }
}
