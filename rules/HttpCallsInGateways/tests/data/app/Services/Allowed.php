<?php

namespace App\Services;

use App\Gateways\StripeGateway;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use stdClass;

final class Allowed
{
    public function run(StripeGateway $gateway, Response $response, stdClass $other): void
    {
        $gateway->chargeCard();
        $response->json();
        $other->get('x');
        Cache::get('key');
    }
}
