<?php

namespace App\Services;

use GuzzleHttp\Client;
use GuzzleHttp\ClientInterface;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

final class Billing
{
    public function __construct(
        private PendingRequest $pending,
        private ?Factory $factory,
        private ClientInterface $guzzle,
        private Client $client,
    ) {}

    public function run(): void
    {
        Http::get('https://example.com');
        Http::withToken('abc')->post('https://example.com');
        $this->pending->get('https://example.com');
        $this->pending?->post('https://example.com');
        $this->factory->get('https://example.com');
        $this->guzzle->request('GET', 'https://example.com');
        $new = new Client();
        $this->client->get('https://example.com');
    }
}
