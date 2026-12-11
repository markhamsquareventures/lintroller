---
id: model-writes-in-models
title: Model writes live in models
summary: Outside the models folder, do not update, save or delete a model. Call a named method on the model.
layer: backend
concern: architecture
engine: phpstan
helpers: [ProjectLayout, Eloquent]
snippet:
  bad: "$invoice->update(['paid_at' => now()]);"
  good: "$invoice->markPaid();"
author: nickbasile
since: 2026-12-10
---

## Why

A change to a record often has a rule that must be true before the write, such as "an invoice that is paid cannot change its amount". When any controller, job or action can call `update()`, each caller must remember that rule, and an agent can skip it with one stray call. When every write goes through a named method on the model, the rule lives in one place and the method name says what the change means.

The rule checks files in `app/` that are not in the models folder (`app/Models` by default). It does not check tests, factories, seeders or migrations. `create()` and `firstOrCreate()` are allowed everywhere, because a new record has no earlier state to protect.

## Do instead

Add a method to the model that names the change, checks its rule, and writes. Call that method from the controller, job or action.

## Bad example

```php
// app/Http/Controllers/InvoicePaymentController.php
public function store(Invoice $invoice)
{
    $invoice->update(['paid_at' => now()]);
}
```

## Good example

```php
// app/Models/Invoice.php
public function markPaid(): void
{
    if ($this->paid_at !== null) {
        throw ValidationException::withMessages(['invoice' => 'This invoice is already paid.']);
    }

    $this->update(['paid_at' => now()]);
}

// app/Http/Controllers/InvoicePaymentController.php
public function store(Invoice $invoice)
{
    $invoice->markPaid();
}
```
