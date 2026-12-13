---
id: no-query-in-loop
title: No queries inside loops
summary: In app code, do not run a query inside a loop or a collection callback. Load the data once before the loop.
stack: laravel
concern: architecture
engine: phpstan
helpers: [ProjectLayout, Eloquent]
snippet:
  bad: "foreach ($users as $user) { $user->posts()->count(); }"
  good: "foreach (User::withCount('posts')->get() as $user) { $user->posts_count; }"
author: nickbasile
since: 2026-12-12
---

## Why

A query inside a loop runs once for each item. A page with 50 users then sends 51 queries to the database, and the page gets slower as the data grows. `Model::preventLazyLoading()` catches a relation that loads lazily, but it does not catch a query that the code runs on purpose, such as `$user->posts()->count()` in a `foreach`. An agent writes this N+1 easily, and nothing stops it.

The rule checks files in `app/`. It reports a call that runs SQL (`get`, `first`, `find`, `count`, `exists`, `sum`, `pluck`, `paginate` and the other terminal methods) on an Eloquent query, a relation or a model class. It reports the call when it is in the body of a `foreach`, `for`, `while` or `do` loop, in the condition of a `while`, `for` or `do` loop, or in a closure that a collection method such as `each`, `map` or `filter` calls once for each item. It does not report the expression that a `foreach` loops over, because that runs once. It does not report a call on a loaded relation, such as `$user->posts->count()`, because that counts a collection in memory. It does not report a closure inside a loop unless a collection method calls it.

## Do instead

Load the data once, before the loop. Eager load relations with `with()`, `withCount()` or `load()`. For records that are not a relation, run one `whereIn` query, key the result by id, and read from it in the loop.

## Bad example

```php
// app/Http/Controllers/TeamController.php
public function show(Team $team)
{
    foreach ($team->users as $user) {
        $user->postCount = $user->posts()->count();
    }

    $team->users->each(function (User $user) {
        $user->latestPost = $user->posts()->latest()->first();
    });
}
```

## Good example

```php
// app/Http/Controllers/TeamController.php
public function show(Team $team)
{
    $team->load(['users' => fn ($users) => $users->withCount('posts')]);

    $latestPosts = Post::whereIn('user_id', $team->users->modelKeys())
        ->latest()
        ->get()
        ->unique('user_id')
        ->keyBy('user_id');

    foreach ($team->users as $user) {
        $user->latestPost = $latestPosts->get($user->id);
    }
}
```
