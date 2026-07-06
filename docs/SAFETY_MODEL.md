# Safety Model

## Core principle

No deployment proceeds without complete safety information. The deployment machine enforces this at validation time, not at execution time.

## Required for every deployment

### 1. Artifact reference

What is being deployed must be identified:

```typescript
artifact: {
  id: 'art-1',           // required
  uri: 'pkg://app/1.0.0', // required
  digest: 'sha256:...',   // recommended
}
```

Without an artifact reference, there is nothing to deploy.

### 2. Target environment

Where the artifact is going must be specified:

```typescript
target: {
  id: 'tgt-1',
  name: 'production',
  environmentRef: 'env://production',  // reference to environments repo
}
```

### 3. Rollback strategy or explicit no-rollback reason

Every deployment must declare how it can be undone, or explicitly acknowledge it cannot:

```typescript
// Option A: rollback strategy
rollback: { strategy: { type: 'previous_artifact', artifactRef: { ... } } }

// Option B: explicit no-rollback
rollback: { noRollback: { explicit: true, reason: '...' } }
```

Silent absence of rollback policy is rejected.

### 4. Verification evidence

Proof that the artifact was verified before deployment:

```typescript
verification: {
  id: 'qual-42',
  source: 'qualification',    // from testing or qualification repo
  summary: 'All gates passed',
  passedAt: '2026-07-01T12:00:00.000Z',
}
```

### 5. Risk level

Assessed deployment risk: `low`, `medium`, `high`, or `critical`.

## Failure handling

### Never silently mark success

`recordDeploymentResult()` requires:
- `deployedAt` timestamp for successful deployments
- `failureDetails` for failed deployments
- Terminal status only (`succeeded`, `failed`, `rolled_back`, `cancelled`)

### Preserve failure details

Failed deployments must include:

```typescript
failureDetails: {
  code: 'HEALTH_CHECK_FAILED',      // machine-readable code
  message: 'Human-readable description',
  details: { ... },                  // optional structured context
  occurredAt: '2026-07-01T02:00:00.000Z',
}
```

Failure details are validated and cannot be omitted for failed runs or results.

### No success with failure details

A result with status `succeeded` must not include `failureDetails`. This prevents ambiguous outcomes.

## Rollback safety

- Rollback plans require their own risk assessment
- Rollback plans require a reason
- Rollback is validated independently from deployment
- Rollback plan references the deployment run it undoes

## Validation enforcement

All safety rules are enforced by validation functions:

| Function | Enforces |
|----------|----------|
| `validateDeploymentPlan()` | All five required fields |
| `validateDeploymentRun()` | Failure details on failed runs |
| `validateDeploymentResult()` | Terminal status, evidence, no silent success |
| `validateRollbackPlan()` | Strategy, reason, risk |
| `validateDeploymentLifecycle()` | Cross-entity consistency |

## What safety does not cover (yet)

- Runtime health checks during deployment
- Automatic rollback triggers
- Provider-side safety gates
- Network or infrastructure validation

These are future concerns for provider integrations and the `engineering` orchestration machine.
