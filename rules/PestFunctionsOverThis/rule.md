---
id: pest-functions-over-this
title: Pest functions over $this
summary: In Pest tests, call the Pest Laravel functions such as get() and actingAs() instead of $this->get().
layer: backend
concern: testing
engine: phpstan
helpers: [ProjectLayout]
snippet:
  bad: "$this->actingAs($user)->post('/users', $data);"
  good: "actingAs($user)->post('/users', $data);"
author: nickbasile
since: 2026-12-12
---

## Why

Pest binds `$this` in a test closure to the test case when the test runs. A static analyzer and an editor cannot see that binding, so they do not know what `$this->get()` returns. They show false errors, or no autocomplete at all. An agent that reads those errors then tries to fix code that works.

The `pestphp/pest-plugin-laravel` package gives each of these methods as a plain function in the `Pest\Laravel` namespace. A plain function has a declared return type, so the analyzer and the editor resolve it.

The rule checks files in `tests/`. It reports a method call on `$this` in a closure that is not in a class, when the method has a function of the same name in `pest-plugin-laravel`. It does not report a call on `$this` in a test class, or a method that has no Pest function, such as `$this->expectException()`. PHPStan only checks the folders in its `paths` setting, so add `tests` to `paths` for this rule to run.

## Do instead

Import the functions with `use function Pest\Laravel\{get, post, actingAs};` and call them directly. A chain such as `actingAs($user)->post(...)` still works, because the function returns the test case.

## Bad example

```php
// tests/Feature/UserTest.php
it('creates a user', function () {
    $this->actingAs(User::factory()->create())
        ->post('/users', ['name' => 'Ada'])
        ->assertRedirect();

    $this->assertDatabaseHas('users', ['name' => 'Ada']);
});
```

## Good example

```php
// tests/Feature/UserTest.php
use function Pest\Laravel\{actingAs, assertDatabaseHas};

it('creates a user', function () {
    actingAs(User::factory()->create())
        ->post('/users', ['name' => 'Ada'])
        ->assertRedirect();

    assertDatabaseHas('users', ['name' => 'Ada']);
});
```
