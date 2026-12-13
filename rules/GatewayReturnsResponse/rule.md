---
id: gateway-returns-response
title: Gateways return the response
summary: A public gateway method returns the raw HTTP response. The caller handles errors and reads the data.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "public function chargeCard(): array"
  good: "public function chargeCard(): Response"
author: nickbasile
since: 2026-12-12
---

## Why

The right way to handle a failed call depends on the call site. A checkout page may show an error, a nightly job may retry, and a webhook may ignore it. When a gateway throws, or turns the body into an array, it makes that choice for every caller and hides the status code.

When the gateway returns the raw response, it only knows how to make the call. The caller decides what a failure means and what data to read.

The rule checks classes in files in the gateways folder (`app/Gateways` by default). It reports each public method whose declared return type is not `Illuminate\Http\Client\Response`, including a method with no return type. It does not report `__construct` or other magic methods, protected and private methods, interfaces, traits, or files outside the gateways folder.

## Do instead

Return the `Response` from the HTTP call. Let the caller check `successful()`, call `throw()` or read `json()`.

## Bad example

```php
// app/Gateways/StripeGateway.php
public function chargeCard(int $amount): array
{
    return Http::post('https://api.stripe.com/v1/charges', ['amount' => $amount])
        ->throw()
        ->json();
}
```

## Good example

```php
// app/Gateways/StripeGateway.php
public function chargeCard(int $amount): Response
{
    return Http::post('https://api.stripe.com/v1/charges', ['amount' => $amount]);
}

// app/Http/Controllers/CheckoutController.php
$charge = $stripe->chargeCard($order->total)->throw()->json();
```
