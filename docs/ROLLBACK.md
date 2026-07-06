# Rollback

## Purpose

Rollback is modeled **separately** from deployment. A `RollbackPlan` is its own entity with its own validation, risk assessment, and lifecycle — not an embedded step in the deployment run.

## Why separate rollback?

1. **Audit clarity** — rollback decisions are distinct from deployment decisions
2. **Risk re-assessment** — rollback may carry different risk than the original deployment
3. **Timing independence** — rollback may happen minutes or days after deployment
4. **Provider differences** — rollback mechanisms vary by provider

## Creating a rollback plan

```typescript
const rollbackPlan = createRollbackPlan({
  deploymentRunId: run.id,
  strategy: {
    type: 'previous_artifact',
    artifactRef: { id: 'art-0', uri: 'pkg://app/0.9.0' },
  },
  target: plan.target,
  risk: 'medium',
  reason: 'Post-deploy health checks failed; reverting to previous version',
});
```

## Rollback strategies

| Strategy | When to use |
|----------|-------------|
| `previous_artifact` | Redeploy the last known-good artifact |
| `snapshot` | Restore environment from a snapshot |
| `provider_rollback` | Use provider-native rollback (e.g., Vercel instant rollback) |
| `custom` | Manual procedure documented in description |

## Validation

`validateRollbackPlan(plan)` checks:

- Rollback plan id and deployment run id
- Valid rollback strategy with required fields
- Target environment reference
- Rollback reason (why rollback is needed)
- Risk level

## Deployment plan rollback vs. rollback plan

The deployment plan's `rollback` field declares **what strategy will be used if rollback is needed**. The `RollbackPlan` is the **actual plan to execute rollback** when the decision is made.

```
DeploymentPlan.rollback     → "If we need to rollback, we will use previous_artifact"
RollbackPlan                → "We are now rolling back run-123 using previous_artifact because health checks failed"
```

## No-rollback deployments

Some deployments explicitly acknowledge no rollback is available (e.g., ephemeral previews, data migrations). This must be declared in the deployment plan:

```typescript
rollback: {
  noRollback: {
    explicit: true,
    reason: 'Database migration is irreversible; manual recovery procedure documented in runbook-42',
  },
}
```

A separate `RollbackPlan` should not be created for deployments with explicit no-rollback policy unless the policy changes.
