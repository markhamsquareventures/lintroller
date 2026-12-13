---
id: no-hidden-inputs
title: No hidden inputs
summary: A form does not carry server state in a hidden input. Keep the value on the server.
layer: frontend
concern: architecture
engine: js
helpers: []
snippet:
  bad: <input type="hidden" name="user_id" value={user.id} />
  good: <Form action={`/users/${user.id}/posts`} method="post">
author: nickbasile
since: 2026-12-12
---

## Why

A hidden field sends server state through the browser. The value can drift from the server copy, and a user can change it before the form is sent.

The rule checks every JSX and TSX file. It reports each `<input>` element whose `type` is the string `hidden`. It does not report an `<input>` that has a spread attribute and no `type`, a `type` that is a variable, or a component such as `<Input>`.

A hidden field is sometimes necessary. The rule asks you to review that need first.

## Do instead

Move the value to the server. Put it in the route, for example `/users/{user}/posts`, or keep it in the session or in data that the controller already has. The controller then does not read the value from the request.

## Bad example

```tsx
export default function Create({ user }: Props) {
  return (
    <form method="post" action="/posts">
      <input type="hidden" name="user_id" value={user.id} />
      <button type="submit">Save</button>
    </form>
  );
}
```

## Good example

```tsx
import { Form } from '@inertiajs/react';

export default function Create({ user }: Props) {
  return (
    <Form action={`/users/${user.id}/posts`} method="post">
      <button type="submit">Save</button>
    </Form>
  );
}
```
