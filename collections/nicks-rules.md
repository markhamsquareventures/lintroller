---
id: nicks-rules
title: Nick's rules
author: nickbasile
rules:
  - model-writes-in-models
  - models-stay-quiet
  - no-model-write-overrides
  - restful-controller-methods
  - no-traits-in-controllers
  - no-try-catch-in-controllers
  - action-shape
  - actions-skip-http
  - no-service-classes
  - http-calls-in-gateways
  - gateway-returns-response
  - no-query-in-loop
  - integer-money-columns
  - constrained-foreign-ids
  - timestamps-over-booleans
  - no-single-use-private-method
  - pest-functions-over-this
  - inertia-max-props
  - no-fetch-in-pages
  - no-hidden-inputs
  - img-has-dimensions
---

These rules keep a Laravel, Inertia and React app in its lanes. Models own their writes and leave side effects to the caller. Controllers keep to the resource verbs and let Laravel render exceptions. Actions have one shape and stay out of HTTP. Each third-party API sits in a gateway that returns the raw response. Migrations store money as integers and constrain every foreign key. Pages talk to the server through Inertia, and the server keeps the state.

Each rule fixes a mistake that coding agents make often, because the shortcut works. The app runs either way. The rules make the long-term shape the easy path.
