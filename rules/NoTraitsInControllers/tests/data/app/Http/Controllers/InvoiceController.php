<?php

namespace App\Http\Controllers;

use App\Concerns\Audits;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;

final class InvoiceController
{
    use AuthorizesRequests, ValidatesRequests;
    use Audits;
    use \App\Concerns\Formats, \Illuminate\Support\Traits\Macroable;

    public function index(): void {}
}
