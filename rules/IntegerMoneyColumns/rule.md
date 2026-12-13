---
id: integer-money-columns
title: Store money as integers
summary: A money column is not float, double or decimal. Store it as an integer in its smallest whole unit.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
options:
  - name: moneyWords
    type: string
    default: price amount total subtotal cost fee balance tax discount salary wage revenue payment refund
    description: The words that mark a money column, separated by spaces. A column matches when one word of its name, split on underscores, is in the list.
snippet:
  bad: "$table->decimal('price', 10, 2);"
  good: "$table->unsignedInteger('price_cents');"
author: nickbasile
since: 2026-12-12
---

## Why

Float math drops pennies, because a float cannot hold most decimal fractions exactly. A decimal column stores the value exactly, but the app turns it into a float or a string as soon as code reads it, and the rounding drift starts there. Integer math is exact. Two integers add, subtract and compare with no rounding.

The rule checks each `float()`, `double()` and `decimal()` call on a `Blueprint` in a migration. It reports the column when one word of its name, split on underscores, is a money word, such as `price`, `unit_price` or `shipping_fee`. It does not report other columns, such as `latitude` or `weight`, or a column name that PHPStan cannot resolve to a string. The rule does not check models, casts or any file outside the migrations folder. PHPStan only checks migrations when `database/migrations` is in the PHPStan `paths`.

## Do instead

Store the value as an integer in its smallest whole unit, such as cents, grams or basis points. Put the unit in the column name (`price_cents`). Convert the value at the edge, when you show it or take it as input.

## Bad example

```php
Schema::create('products', function (Blueprint $table) {
    $table->id();
    $table->decimal('price', 10, 2);
});
```

## Good example

```php
Schema::create('products', function (Blueprint $table) {
    $table->id();
    $table->unsignedInteger('price_cents');
});
```
