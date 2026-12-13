---
id: no-traits-in-controllers
title: No traits in controllers
summary: A controller does not use a trait. Move shared behavior to an action or a base controller.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "use ExportsCsv;"
  good: "$csv = $exportInvoices->handle($invoices);"
author: nickbasile
since: 2026-12-12
---

## Why

A trait hides behavior. A reader of the controller sees a method call, and must search the trait files to find where the method comes from. An action or a base controller shows the behavior as a class that the controller calls or extends, so a reader can follow the call.

The rule checks files in the controllers folder (`app/Http/Controllers` by default). It reports each `use SomeTrait;` inside a class. It does not report traits in the `Illuminate\` namespace, because older Laravel base controllers use `AuthorizesRequests` and `ValidatesRequests`. It does not check files outside the controllers folder.

## Do instead

Move the shared behavior to an action and call it from the controller. When many controllers need the same setup, put it in a base controller that they extend.

## Bad example

```php
// app/Http/Controllers/InvoiceController.php
final class InvoiceController
{
    use ExportsCsv;

    public function index() { return $this->csv(Invoice::all()); }
}
```

## Good example

```php
// app/Http/Controllers/InvoiceController.php
final class InvoiceController
{
    public function index(ExportInvoices $exportInvoices)
    {
        return $exportInvoices->handle(Invoice::all());
    }
}
```
