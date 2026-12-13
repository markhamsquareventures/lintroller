---
id: restful-controller-methods
title: Controllers keep resource method names
summary: A controller has only index, create, store, show, edit, update, destroy and __invoke as public methods.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "public function markPaid(Invoice $invoice) {}"
  good: "InvoicePaymentController::store(Invoice $invoice)"
author: nickbasile
since: 2026-12-12
---

## Why

A controller with known method names is easy to find and easy to read. When a reader sees `InvoicePaymentController`, they know that `store` pays the invoice. A controller that grows methods such as `markPaid`, `export` and `archive` becomes a list of unrelated actions, and each new verb makes the file harder to scan.

The rule checks files in the controllers folder (`app/Http/Controllers` by default). It reports each public method that the class declares itself, unless the name is `index`, `create`, `store`, `show`, `edit`, `update`, `destroy` or `__invoke`. It does not report inherited methods, magic methods such as `__construct`, or protected and private methods. It does not check files outside the controllers folder.

## Do instead

Make a new controller for the other verb. Name it for the thing that changes, and give it the resource method that fits.

## Bad example

```php
// app/Http/Controllers/InvoiceController.php
public function markPaid(Invoice $invoice)
{
    $invoice->markPaid();
}
```

## Good example

```php
// app/Http/Controllers/InvoicePaymentController.php
public function store(Invoice $invoice)
{
    $invoice->markPaid();
}
```
