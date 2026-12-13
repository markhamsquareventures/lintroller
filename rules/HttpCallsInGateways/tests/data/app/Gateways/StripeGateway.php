<?php

namespace App\Gateways;

use GuzzleHttp\Client;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

final class StripeGateway
{
    public function chargeCard(): Response
    {
        $client = new Client();

        return Http::withToken('abc')->post('https://example.com');
    }
}
