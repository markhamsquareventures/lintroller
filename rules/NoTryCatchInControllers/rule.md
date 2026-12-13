---
id: no-try-catch-in-controllers
title: No try and catch in controllers
summary: A controller does not catch exceptions. Throw a framework exception and let Laravel render it.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "try { $invoice->markPaid(); } catch (Exception $e) { ... }"
  good: "$invoice->markPaid(); // throws ValidationException"
author: nickbasile
since: 2026-12-12
---

## Why

A catch block in a controller turns an error into a response by hand. Each controller then handles errors in its own way, and a caught exception can hide a real failure. Laravel already renders the framework exceptions in one place, and the same exception gives the right response for each kind of request.

The rule checks files in the controllers folder (`app/Http/Controllers` by default). It reports each `try` block that has at least one `catch`. It does not report a `try` block that has only `finally`. It does not check files outside the controllers folder.

## Do instead

Throw a framework exception and let the exception handler render it. Use `ValidationException`, `ModelNotFoundException` or `abort()`. When a model method guards a rule, it throws `ValidationException::withMessages([...])`. Inertia renders that as a redirect with the error bag, and a JSON request gets a 422 response.

## Bad example

```php
// app/Http/Controllers/InvoicePaymentController.php
public function store(Invoice $invoice)
{
    try {
        $invoice->markPaid();
    } catch (Exception $e) {
        return back()->with('error', $e->getMessage());
    }
}
```

## Good example

```php
// app/Models/Invoice.php
public function markPaid(): void
{
    throw_if($this->paid_at, ValidationException::withMessages(['invoice' => 'Already paid.']));
    $this->update(['paid_at' => now()]);
}

// app/Http/Controllers/InvoicePaymentController.php
public function store(Invoice $invoice)
{
    $invoice->markPaid();
}
```
