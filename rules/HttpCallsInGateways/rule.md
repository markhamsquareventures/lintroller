---
id: http-calls-in-gateways
title: HTTP calls live in gateways
summary: Outside the gateways folder, do not call the Http facade or a Guzzle client. Call a named gateway method.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "Http::post('https://api.stripe.com/v1/charges', $data);"
  good: "$stripe->chargeCard($data);"
author: nickbasile
since: 2026-12-12
---

## Why

An outside service has one set of URLs, headers, tokens and timeouts. When any controller, job or action can call it with `Http::post()`, each caller repeats those details, and a change to the service means a search through the whole app. A test must fake each call site on its own.

When every call goes through one gateway class, there is one place to change, fake and test each integration.

The rule checks files in `app/` that are not in the gateways folder (`app/Gateways` by default). It reports static calls on the `Http` facade, method calls on a `PendingRequest`, an HTTP client `Factory` or a `GuzzleHttp\ClientInterface`, and `new GuzzleHttp\Client`. It does not check tests, seeders or migrations. A chain such as `Http::withToken()->get()` is reported once.

## Do instead

Put the integration in a class in the gateways folder, named after the service, such as `StripeGateway`. Give each method a name for its intent, such as `chargeCard`. In tests of the callers, use `Http::fake()`.

## Bad example

```php
// app/Http/Controllers/CheckoutController.php
public function store(Order $order)
{
    Http::withToken(config('services.stripe.key'))
        ->post('https://api.stripe.com/v1/charges', ['amount' => $order->total]);
}
```

## Good example

```php
// app/Gateways/StripeGateway.php
public function chargeCard(int $amount): Response
{
    return Http::withToken(config('services.stripe.key'))
        ->post('https://api.stripe.com/v1/charges', ['amount' => $amount]);
}

// app/Http/Controllers/CheckoutController.php
public function store(Order $order, StripeGateway $stripe)
{
    $stripe->chargeCard($order->total);
}
```
