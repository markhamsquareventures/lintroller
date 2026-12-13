<?php

namespace App\Gateways;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

interface SlackApi
{
    public function post(): array;
}

trait BuildsRequests
{
    public function build(): string
    {
        return '';
    }
}

final class SlackGateway
{
    public static function notify(): Response
    {
        return Http::post('https://example.com');
    }

    public static function channels(): int
    {
        return 1;
    }
}
