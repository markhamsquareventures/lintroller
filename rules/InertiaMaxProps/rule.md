---
id: inertia-max-props
title: Limit the props on an Inertia page
summary: An Inertia page render sends at most 5 props. Pass a resource or the whole object instead.
layer: cross-boundary
concern: architecture
engine: phpstan
helpers: [InertiaRender]
options:
  - name: maxProps
    type: integer
    default: 5
    description: The most props that one page render can send.
snippet:
  bad: "Inertia::render('Users/Show', ['id' => $user->id, 'name' => $user->name, ...]);"
  good: "Inertia::render('Users/Show', ['user' => UserResource::make($user)]);"
author: nickbasile
since: 2026-12-10
---

## Why

A render with many props usually takes one object apart into loose values. The page then gets a flat list of values with no shape, and each new field needs a change in the controller and in the page. A resource or the whole object keeps the shape in one place.

The rule counts the top-level keys of the props array in `Inertia::render()`, `inertia()` and `render()` on a `ResponseFactory`. Deferred and optional props count. When the props come from a variable, the rule counts the keys that PHPStan knows. When PHPStan does not know the keys, the rule does not report. Shared props from middleware do not count.

## Do instead

Pass the model or a resource as one prop. Use a resource when the page needs a different shape than the model.

## Bad example

```php
return Inertia::render('Users/Show', [
    'id' => $user->id,
    'name' => $user->name,
    'email' => $user->email,
    'avatar' => $user->avatar_url,
    'role' => $user->role,
    'joinedAt' => $user->created_at,
]);
```

## Good example

```php
return Inertia::render('Users/Show', [
    'user' => UserResource::make($user),
]);
```
