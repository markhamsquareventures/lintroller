---
id: timestamps-over-booleans
title: Use timestamps instead of booleans
summary: A migration does not use a boolean named is_ or has_. Use a nullable timestamp such as published_at.
layer: backend
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
options:
  - name: prefixes
    type: string
    default: "is_ has_"
    description: The column name prefixes that mark a boolean state. Separate the prefixes with a space.
snippet:
  bad: "$table->boolean('is_published');"
  good: "$table->timestamp('published_at')->nullable();"
author: nickbasile
since: 2026-12-12
---

## Why

A boolean says that a state is true, but not when it became true. A nullable timestamp says both. `null` still reads as false, and the value records when the state changed. You can sort by it, filter by a date range, and answer "when" without a second column or a log table.

The rule checks each `boolean()` call on a `Blueprint` in a migration. It reports a column whose name starts with one of the prefixes in the `prefixes` option (`is_ has_` by default, compared with no regard to case). It does not report other boolean columns, columns with a name that PHPStan cannot read as a string, models, or files outside the migrations folder. PHPStan only checks migrations when `database/migrations` is in the PHPStan `paths`.

## Do instead

Use a nullable timestamp that names the event, such as `published_at` instead of `is_published`. Check the state with `whereNotNull('published_at')` or a cast to a date.

## Bad example

```php
Schema::create('articles', function (Blueprint $table) {
    $table->id();
    $table->boolean('is_published')->default(false);
});
```

## Good example

```php
Schema::create('articles', function (Blueprint $table) {
    $table->id();
    $table->timestamp('published_at')->nullable();
});
```
