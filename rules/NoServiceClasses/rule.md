---
id: no-service-classes
title: Do not make service classes
summary: A class in app/ does not end in Service. Use an action with one handle() method, or a Gateway for a third-party API.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "class InvoiceService { public function send() {} public function void() {} }"
  good: "final readonly class SendInvoice { public function handle() {} }"
author: nickbasile
since: 2026-12-12
---

## Why

A service class has no limit on its size. Each new need adds a method, and the class grows until it holds many jobs and many dependencies. An action has one job, so it stays small and its name says what it does.

The rule checks each class in `app/` whose short name ends in `Service`. It does not report `ServiceProvider` classes, because their names end in `Provider`. It does not check tests, interfaces, traits or enums.

## Do instead

Write an action with one `handle()` method when a second caller needs the code. Write a Gateway class when the code talks to a third-party API.

## Bad example

```php
namespace App\Services;

class InvoiceService
{
    public function send(Invoice $invoice): void {}

    public function void(Invoice $invoice): void {}
}
```

## Good example

```php
namespace App\Actions;

final readonly class SendInvoice
{
    public function handle(Invoice $invoice): void {}
}
```
