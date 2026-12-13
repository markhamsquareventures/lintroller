---
id: no-single-use-private-method
title: No single-use private methods
summary: Do not extract a private method that the class calls only once. Inline the code at its one call site.
stack: laravel
concern: architecture
engine: phpstan
helpers: []
snippet:
  bad: "return $this->totalWithTax($order);"
  good: "return $order->subtotal + $order->tax;"
author: nickbasile
since: 2026-12-12
---

## Why

A private method with one caller makes the reader jump to another part of the file to read code that runs in one place. It also adds a name that someone must keep correct when the code changes. An agent extracts these methods often, because a short method looks clean, but the class gets longer and harder to follow.

The rule checks each class and enum. It reports a private method that the class refers to exactly once. A reference is a call such as `$this->name()`, `$other->name()` on another instance of the class, `self::name()` or `static::name()`, a first-class callable such as `$this->name(...)`, an array callable such as `[$this, 'name']`, or the method name as a string argument. It does not report a method with no references, because PHPStan already reports that dead code. It does not report the constructor, a magic method, a private method in a trait, or a method that calls itself.

## Do instead

Inline the code at its one call site. When an expression is hard to read, put it in a local variable with a clear name. Extract a method when a second caller needs the same code.

## Bad example

```php
// app/Actions/ChargeOrder.php
public function handle(Order $order): int
{
    return $this->totalWithTax($order);
}

private function totalWithTax(Order $order): int
{
    return $order->subtotal + $order->tax;
}
```

## Good example

```php
// app/Actions/ChargeOrder.php
public function handle(Order $order): int
{
    return $order->subtotal + $order->tax;
}
```
