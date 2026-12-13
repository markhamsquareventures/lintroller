<?php

namespace App\Gateways;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

final class StripeGateway
{
    public function __construct(private string $key = '') {}

    public function chargeCard(): Response
    {
        return Http::post('https://example.com');
    }

    public function listCharges(): array
    {
        return Http::get('https://example.com')->json();
    }

    public function refund()
    {
        return Http::post('https://example.com');
    }

    public function findCustomer(): ?Response
    {
        return null;
    }

    public function void(): void {}

    public function __toString(): string
    {
        return 'stripe';
    }

    protected function client(): string
    {
        return $this->key;
    }

    private function token(): string
    {
        return $this->key;
    }
}
