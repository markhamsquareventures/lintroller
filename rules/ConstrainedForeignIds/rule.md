---
id: constrained-foreign-ids
title: Constrain foreign keys
summary: A migration column that points at another table has a foreign key constraint. Chain constrained() on foreignId().
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "$table->foreignId('user_id');"
  good: "$table->foreignId('user_id')->constrained();"
author: nickbasile
since: 2026-12-12
---

## Why

A foreign key constraint stops orphan rows. Without it, a row can point at a user that no longer exists, and the app must guard against that in each query and each page. With the constraint, the database refuses the bad write and the guard code is not needed.

The rule reports two things in a migration. The first is a `foreignId()`, `foreignIdFor()`, `foreignUuid()`, `foreignUlid()`, `foreignUuidFor()` or `foreignUlidFor()` call with no `constrained()` or `references()` call in its chain. The second is an `unsignedBigInteger()`, `bigInteger()`, `integer()`, `unsignedInteger()`, `uuid()` or `ulid()` column whose name ends in `_id`, when the same closure has no `$table->foreign()` call for that column. The rule reports on the line of the column call. It does not check models or any file outside the migrations folder. PHPStan only checks migrations when `database/migrations` is in the PHPStan `paths`.

## Do instead

Chain `constrained()` on `foreignId()`. For another column type, add `$table->foreign('column')->references('id')->on('table')` in the same closure.

## Bad example

```php
Schema::create('posts', function (Blueprint $table) {
    $table->id();
    $table->foreignId('user_id');
});
```

## Good example

```php
Schema::create('posts', function (Blueprint $table) {
    $table->id();
    $table->foreignId('user_id')->constrained();
});
```
