# Deployment Runs

## Purpose

A `DeploymentRun` is an execution instance of a deployment plan against a deployment target. Runs track the lifecycle from planning through completion.

## Creating a run

```typescript
const run = createDeploymentRun({
  plan,    // validated DeploymentPlan
  target,  // matching DeploymentTarget
  status: 'ready',  // optional, defaults to 'planned'
});
```

Prerequisites:
- Plan must pass `validateDeploymentPlan()`
- Target must pass `validateDeploymentTarget()`
- Plan target environment must match target environment

## Status transitions

Use `transitionDeploymentRun()` to move through the lifecycle:

```typescript
let run = createDeploymentRun({ plan, target, status: 'ready' });

run = transitionDeploymentRun(run, 'running');
// run.startedAt is set automatically

run = transitionDeploymentRun(run, 'succeeded');
// run.completedAt is set automatically
```

For failures, failure details are required:

```typescript
run = transitionDeploymentRun(run, 'failed', {
  failureDetails: {
    code: 'HEALTH_CHECK_FAILED',
    message: 'New revision failed health checks after 5 minutes',
    details: { revisionId: 'rev_abc', checksFailed: 3 },
    occurredAt: new Date().toISOString(),
  },
});
```

## Initial statuses

Runs can only be created with `planned` or `ready` status. Other statuses are reached via transitions.

## Validation

`validateDeploymentRun(run)` enforces:

- Required fields: id, planId, targetId, status
- Failed runs must have failure details with code, message, and occurredAt
- Status must be a valid deployment status

## Run metadata

The optional `metadata` field can store provider-specific operation ids, logs references, or other execution context without polluting the core model.

## Relationship to results

A run represents execution state. A `DeploymentResult` records the final outcome. Results are created separately via `recordDeploymentResult()` and reference the run by `runId`.
