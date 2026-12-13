---
id: no-model-write-overrides
title: No model write overrides
summary: Do not override save(), update() or delete() in a model. Add a named state-change method.
layer: backend
concern: architecture
engine: phpstan
helpers: [Eloquent]
snippet:
  bad: "public function save(array $options = []): bool"
  good: "public function markPaid(): void"
author: nickbasile
since: 2026-12-12
---

## Why

An override of `save()` hides a rule behind a generic name. The rule then runs on every write, also where the caller did not expect it, such as a seeder, a factory or an unrelated update. A reader of `$invoice->save()` cannot see that it does more than save. A named method says what the change means and runs only when a caller asks for that change.

The rule checks each class that extends `Illuminate\Database\Eloquent\Model` in any analysed file. It reports a method with one of these names, in any letter case: `save`, `update`, `delete`, `fill`, `forceFill`, `push`, `touch`, `increment`, `decrement`, `forceDelete`, `restore`, the `Quietly` forms of these, `saveOrFail`, `updateOrFail` and `deleteOrFail`. It does not report other methods, or classes that are not models.

## Do instead

Add a method that names the change, checks its rule, and then writes. Call that method from the controller, job or action.

## Bad example

```php
// app/Models/Invoice.php
public function save(array $options = []): bool
{
    $this->total = $this->lines->sum('amount');

    return parent::save($options);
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
```
