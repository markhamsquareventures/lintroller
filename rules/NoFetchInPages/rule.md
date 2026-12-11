---
id: no-fetch-in-pages
title: No fetch or axios in Inertia pages
summary: Inertia page files do not call fetch or import axios. Use the Inertia Form component or the router.
layer: frontend
concern: architecture
engine: js
helpers: [project-layout]
snippet:
  bad: "const save = () => fetch(`/users/${user.id}`, { method: 'PUT' });"
  good: "<Form action={`/users/${user.id}`} method=\"put\">"
author: nickbasile
since: 2026-12-10
---

## Why

An Inertia page gets its data from the server as props. A page that calls `fetch` or axios keeps a second copy of server state in the browser. That copy can drift from the props, and it skips the Inertia features that handle loading, errors and validation.

The rule checks every file in the pages folder (`resources/js/pages` by default), subfolders included. It reports each call to `fetch()`, `window.fetch()` or `globalThis.fetch()`, and each import of axios.

## Do instead

Use the Inertia `Form` component to send data. Use the router to reload props, and deferred props or `WhenVisible` for slow data.

## Bad example

```tsx
export default function Show({ user }: Props) {
  const save = () => fetch(`/users/${user.id}`, { method: 'PUT' });

  return <button onClick={save}>Save</button>;
}
```

## Good example

```tsx
import { Form } from '@inertiajs/react';

export default function Show({ user }: Props) {
  return (
    <Form action={`/users/${user.id}`} method="put">
      <button type="submit">Save</button>
    </Form>
  );
}
```
