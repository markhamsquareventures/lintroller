---
id: inertia-defaults
title: Inertia defaults
author: nickbasile
rules:
  - model-writes-in-models
  - inertia-max-props
  - no-fetch-in-pages
---

These three rules keep a Laravel, Inertia and React app in its lanes. Models own their writes, so a state change has one name and one place to look. Controllers hand a page one object instead of a pile of loose props. Pages talk to the server through Inertia, not through `fetch` or axios.

Each one fixes a mistake that coding agents make often, because the shortcut works. The app runs either way. The rules make the long-term shape the easy path.
