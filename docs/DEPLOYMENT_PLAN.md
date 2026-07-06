# Deployment Plans

## Purpose

A `DeploymentPlan` captures the intent to deploy a verified artifact into a target environment. Plans are created, validated, and then used to initiate deployment runs.

## Creating a plan

```typescript
const plan = createDeploymentPlan({
  artifact: { id: 'art-1', uri: 'pkg://app/1.0.0' },
  target: { id: 'tgt-1', name: 'staging', environmentRef: 'env://staging' },
  rollback: { strategy: { type: 'snapshot', snapshotId: 'snap-001' } },
  verification: {
    id: 'ver-1',
    source: 'testing',
    summary: 'All integration tests passed',
    passedAt: '2026-07-01T00:00:00.000Z',
  },
  risk: 'low',
});
```

The function generates a unique `id` (prefixed `plan-`) and `createdAt` timestamp.

## Validation

`validateDeploymentPlan(plan)` enforces safety rules:

| Rule | Error code |
|------|------------|
| Artifact id and uri required | `MISSING_ARTIFACT_ID`, `MISSING_ARTIFACT_URI` |
| Target id, name, environmentRef required | `MISSING_TARGET_*` |
| Rollback strategy or explicit no-rollback | `MISSING_ROLLBACK` |
| Verification id, source, summary, passedAt | `MISSING_VERIFICATION_*` |
| Risk level required | `MISSING_RISK` |

A plan that fails validation cannot be used to create a deployment run.

## Rollback policy

Every plan must declare either:

**A rollback strategy:**
- `previous_artifact` — deploy a known previous artifact
- `snapshot` — restore from an environment snapshot
- `provider_rollback` — use provider-native rollback
- `custom` — manual or scripted rollback procedure

**Or an explicit no-rollback reason:**
```typescript
rollback: {
  noRollback: {
    explicit: true,
    reason: 'Ephemeral preview environment; no state to preserve',
    acknowledgedBy: 'engineer@example.com',
  },
}
```

## Optional fields

- `provider` — intended provider type (vercel, docker, etc.)
- `metadata` — arbitrary key-value data for tooling integration

## Plan immutability

Plans are snapshots. Once created, modifying a plan should produce a new plan with a new id. Runs reference plan ids to maintain audit trail integrity.
