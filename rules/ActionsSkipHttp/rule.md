---
id: actions-skip-http
title: Keep HTTP code out of actions
summary: An action does not read the request, call Gate or authorize(). The controller does that and passes plain values to handle().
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
  bad: "public function handle(Request $request) { $request->user(); }"
  good: "public function handle(User $user, string $name) {}"
author: nickbasile
since: 2026-12-12
---

## Why

An action that reads the request only runs inside an HTTP request. A job, a console command or a test must build a fake request first, and the action hides what data it needs. When the controller reads the request, validates it and checks the policy, the action takes plain values or models and runs the same from anywhere.

The rule checks each file in the actions path (`app/Actions` by default). It reports a parameter typed as `Illuminate\Http\Request` or as a form request, a call to `request()`, a static call on the `Gate` or `Request` facades, and a call to a method named `authorize()`. It does not check controllers or other files. It skips the subfolders in `ignoredFolders`. A facade that you reach through a global alias, such as `\Request`, is not reported.

## Do instead

Read and validate the request in the controller, and check the policy there. Pass plain values or models to `handle()`.

## Bad example

```php
final readonly class UpdateProfile
{
    public function handle(Request $request): void
    {
        Gate::authorize('update', $request->user());

        $request->user()->updateName($request->string('name'));
    }
}
```

## Good example

```php
final readonly class UpdateProfile
{
    public function handle(User $user, string $name): void
    {
        $user->updateName($name);
    }
}
```
