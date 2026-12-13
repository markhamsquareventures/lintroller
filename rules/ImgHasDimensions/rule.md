---
id: img-has-dimensions
title: Images have a width and a height
summary: An img element sets width and height, so the browser reserves the space before the image loads.
layer: frontend
concern: ui
engine: js
helpers: []
snippet:
  bad: <img src={user.avatar} alt="" />
  good: <img src={user.avatar} alt="" width={40} height={40} />
author: nickbasile
since: 2026-12-12
---

## Why

An image without a size has no height until it loads. The text below it then jumps down, which is a layout shift.

The rule checks every JSX and TSX file. It reports each `<img>` element that has no `width` attribute or no `height` attribute. It does not report an `<img>` that has a spread attribute, because the props can set the size. It does not report a component such as `<Image>`.

## Do instead

Set `width` and `height` to the intrinsic size of the image. CSS can still scale the image. The browser uses the two values to reserve the space before the image loads.

## Bad example

```tsx
export function Avatar({ user }: Props) {
  return <img src={user.avatar} alt="" className="size-10 rounded-full" />;
}
```

## Good example

```tsx
export function Avatar({ user }: Props) {
  return <img src={user.avatar} alt="" width={40} height={40} className="size-10 rounded-full" />;
}
```
