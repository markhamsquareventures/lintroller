<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreInvoiceRequest extends FormRequest
{
    /** @return array<string, string> */
    public function rules(): array
    {
        return ['amount' => 'required|integer'];
    }
}
