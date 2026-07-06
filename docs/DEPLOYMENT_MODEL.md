# Deployment Model

## Overview

The deployment model describes how verified software artifacts move from the packages/build pipeline into target environments. It is the canonical data model for the `deployment` engineering machine.

## Entities

### DeploymentPlan

Represents **intent** to deploy. Created before any execution. Must pass validation before a run can be created.

Required fields:
- `artifact` — reference to a verified package artifact
- `target` — reference to a target environment
- `rollback` — strategy or explicit no-rollback reason
- `verification` — evidence from testing/qualification
- `risk` — assessed risk level (`low`, `medium`, `high`, `critical`)

### DeploymentTarget

Binds an environment to a provider configuration. Environments are defined in the `environments` repository; deployment targets add provider-specific configuration.

### DeploymentRun

An **execution instance** of a plan against a target. Tracks lifecycle status:

```
planned → ready → running → succeeded | failed | rolled_back | cancelled
```

### DeploymentResult

A **recorded outcome** of a run. Terminal statuses only. Never silently marks success.

### RollbackPlan

A **separate plan** to undo a deployment. Not embedded in the deployment plan's execution — rollback is its own modeled operation.

### DeploymentReport

A summary artifact combining run, plan, result, and optional rollback plan into a human-readable report.

## Lifecycle

```
createDeploymentPlan()
       ↓
validateDeploymentPlan()
       ↓
createDeploymentTarget()
       ↓
createDeploymentRun()
       ↓
transitionDeploymentRun()  (running → succeeded/failed)
       ↓
recordDeploymentResult()
       ↓
createRollbackPlan()       (if needed)
       ↓
summarizeDeployment()
```

## Status semantics

| Status | Meaning |
|--------|---------|
| `planned` | Run created, not yet ready |
| `ready` | Validated and ready to execute |
| `running` | Deployment in progress |
| `succeeded` | Artifact deployed successfully |
| `failed` | Deployment failed; details preserved |
| `rolled_back` | Deployment was rolled back |
| `cancelled` | Deployment was cancelled before completion |

## Risk levels

| Risk | Typical use |
|------|-------------|
| `low` | Dev/preview environments, non-breaking changes |
| `medium` | Staging, feature flags, incremental rollouts |
| `high` | Production deployments, schema changes |
| `critical` | Production with no rollback, infrastructure changes |

## Design principles

1. **Model-first** — types and validation before execution
2. **Evidence-required** — no deployment without verification proof
3. **Failure-preserving** — failed deployments retain full failure context
4. **Rollback-separated** — rollback is its own plan, not an afterthought
5. **Provider-agnostic** — core model does not depend on any cloud provider
