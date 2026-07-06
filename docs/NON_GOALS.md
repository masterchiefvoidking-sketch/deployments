# Non-Goals

This document explicitly states what the `deployment` repository does **not** do. These boundaries prevent scope creep and clarify ownership across the engineering machine ecosystem.

## Not a build system

Building compiles source code into artifacts. That is `build`'s job. Deployment consumes build output (via `packages`) but never compiles code.

## Not a testing framework

Testing verifies software behavior. That is `testing`'s job. Deployment requires verification evidence from testing/qualification but does not run tests.

## Not a package manager

Packaging creates distributable artifacts with versions and metadata. That is `packages`'s job. Deployment references package artifacts but does not create or version them.

## Not an environment manager

Environments define deployment destinations (staging, production, etc.). That is `environments`'s job. Deployment references environments via `environmentRef` but does not define them.

## Not a release notes generator

Releases announce what changed and communicate with stakeholders. That is `releases`'s job (future). Deployment records what was deployed but does not generate release communications.

## Not a CI provider

CI orchestrates build, test, and deploy pipelines. GitHub Actions, Vercel, and similar platforms are CI/CD providers. Deployment models the deploy step but does not replace CI orchestration.

## Not a cloud provider

Cloud providers host infrastructure. Vercel, AWS, Docker, and similar platforms provide hosting. Deployment will integrate with providers via adapter repositories but does not host anything.

## Not a container runtime

Running containers is infrastructure execution. Future `containers` and `provider-docker` repositories will handle container concerns. Deployment references container artifacts but does not run them.

## Not a persistence layer

This baseline has no database, file storage, or state persistence. All operations are in-memory. Future integration with `events` and storage systems is anticipated but not implemented.

## Not a UI

There is no web interface, CLI, or terminal UI. Deployment is a library consumed by other engineering machines (`engineering`, `workbench`, `terminal`).

## Not an orchestrator

The `engineering` machine (future) will orchestrate the full pipeline: build → test → package → qualify → deploy. Deployment handles only the deploy phase.

## Summary

```
build        → creates artifacts
testing      → verifies behavior
packages     → versions artifacts
qualification → gates production readiness
environments → defines destinations
deployment   → models moving artifacts to destinations  ← THIS REPO
releases     → announces changes
providers    → execute against infrastructure
engineering  → orchestrates the full pipeline
```
