---
id: action-shape
title: Give every action the same shape
summary: An action class is final and readonly, and its only public method besides the constructor is handle().
layer: backend
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
options:
  - name: ignoredFolders
    type: string
    default: Fortify
    description: Subfolders of the actions path to skip, separated by spaces. Fortify action classes follow Fortify contracts.
snippet:
  bad: "class SendInvoice { public function run() {} }"
  good: "final readonly class SendInvoice { public function handle() {} }"
author: nickbasile
since: 2026-12-12
---

## Why

When every action has the same shape, a reader knows where to look. The entry point is always `handle()`, the class has no hidden state, and nothing extends it by accident. A class with three public methods is a small service in disguise, and a caller can use the methods in an order the author did not plan.

The rule checks each class in the actions path (`app/Actions` by default). It reports each problem as its own message: the class is not `final`, the class is not `readonly`, the class has no public `handle()` method, or the class has a public method that is not `handle()` or `__construct`. It does not check other files, interfaces, traits, enums or anonymous classes. It skips the subfolders in `ignoredFolders`.

## Do instead

Mark the class `final readonly`. Keep one public method, `handle()`. Make every helper method private, or move it into its own action.

## Bad example

```php
namespace App\Actions;

class SendInvoice
{
    public function run(Invoice $invoice): void {}

    public function preview(Invoice $invoice): string {}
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
