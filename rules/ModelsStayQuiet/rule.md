---
id: models-stay-quiet
title: Models stay quiet
summary: A model changes state and returns. The controller or action dispatches the job, event or notification.
layer: backend
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "SendReceipt::dispatch($this);"
  good: "SendReceipt::dispatch($invoice);"
author: nickbasile
since: 2026-12-12
---

## Why

A model is the write boundary. When a model method also dispatches a job, fires an event or sends a notification, every caller of that method gets the side effect, also a seeder, a test or a console command that did not want it. The side effect also runs before the caller knows if the whole change worked. When the caller decides what happens after the write, each side effect sits next to the code that wants it.

The rule checks files in the models folder (`app/Models` by default). It reports `dispatch()`, `dispatch_sync()`, `event()` and `broadcast()` calls, `dispatch`, `dispatchSync`, `dispatchIf` and `dispatchUnless` static calls, `notify()` and `notifyNow()` calls, static calls on the `Notification`, `Event`, `Bus` and `Queue` facades, and any use of a class from the actions folder. It does not report the `$dispatchesEvents` property, and it does not check files outside the models folder.

## Do instead

Make the model method change state and return. Dispatch the job, event or notification from the controller or the action that called the method, after the write.

## Bad example

```php
// app/Models/Invoice.php
public function markPaid(): void
{
    $this->update(['paid_at' => now()]);

    SendReceipt::dispatch($this);
}
```

## Good example

```php
// app/Models/Invoice.php
public function markPaid(): void
{
    $this->update(['paid_at' => now()]);
}

// app/Http/Controllers/InvoicePaymentController.php
public function store(Invoice $invoice)
{
    $invoice->markPaid();

    SendReceipt::dispatch($invoice);
}
```
