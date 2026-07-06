# deployment

The canonical deployment machine for the personal digital ecosystem.

**deployment** models, validates, and records the movement of verified software artifacts into target environments. It is a local, model-first engineering machine that future tools can use to plan, validate, execute, summarize, and roll back deployments.

## What deployment is

Deployment is the act of moving a **verified artifact** into a **target environment** with:

- A documented **rollback strategy** (or explicit no-rollback reason)
- **Verification evidence** that the artifact is safe to deploy
- An assessed **risk level**
- A recorded **result** that never silently claims success

This repository provides the types, validation rules, and lifecycle functions for that process.

## What deployment is not

| Concern | Owned by |
|---------|----------|
| Building software | `build` |
| Testing software | `testing` |
| Creating packages | `packages` |
| Defining environments | `environments` |
| Announcing releases | `releases` (future) |
| Running CI pipelines | CI providers (GitHub Actions, etc.) |
| Hosting infrastructure | Cloud providers (Vercel, Docker, etc.) |

**deployment** does not replace Vercel, Docker, GitHub Actions, cloud providers, or servers. It models the deployment decision and lifecycle; provider adapters (future) will execute against real infrastructure.

## Core concepts

| Type | Purpose |
|------|---------|
| `DeploymentPlan` | Intent to deploy an artifact to an environment |
| `DeploymentTarget` | Environment bound to a provider configuration |
| `DeploymentRun` | Execution of a plan against a target |
| `DeploymentResult` | Recorded outcome with evidence and failure details |
| `RollbackPlan` | Separate plan to undo a deployment |
| `DeploymentReport` | Human-readable summary of a deployment lifecycle |

## Example usage

```typescript
import {
  createDeploymentPlan,
  validateDeploymentPlan,
  createDeploymentTarget,
  createDeploymentRun,
  transitionDeploymentRun,
  recordDeploymentResult,
  createRollbackPlan,
  summarizeDeployment,
} from 'deployment';

// 1. Plan a deployment
const plan = createDeploymentPlan({
  artifact: { id: 'art-1', uri: 'pkg://my-app/1.2.0', digest: 'sha256:abc123' },
  target: { id: 'tgt-prod', name: 'production', environmentRef: 'env://production' },
  rollback: {
    strategy: {
      type: 'previous_artifact',
      artifactRef: { id: 'art-0', uri: 'pkg://my-app/1.1.0' },
    },
  },
  verification: {
    id: 'qual-42',
    source: 'qualification',
    summary: 'All production gates passed',
    passedAt: '2026-07-01T12:00:00.000Z',
  },
  risk: 'medium',
  provider: 'vercel',
});

const planValidation = validateDeploymentPlan(plan);
if (!planValidation.valid) {
  throw new Error(planValidation.issues.map((i) => i.message).join('; '));
}

// 2. Bind a target
const target = createDeploymentTarget({
  environment: plan.target,
  provider: 'vercel',
  configuration: { projectId: 'prj_abc' },
});

// 3. Create and execute a run
let run = createDeploymentRun({ plan, target, status: 'ready' });
run = transitionDeploymentRun(run, 'running');
run = transitionDeploymentRun(run, 'succeeded');

// 4. Record the result (never silent success)
const result = recordDeploymentResult({
  run,
  plan,
  status: 'succeeded',
  summary: 'Deployed my-app 1.2.0 to production',
  deployedAt: new Date().toISOString(),
});

// 5. Model rollback separately
const rollbackPlan = createRollbackPlan({
  deploymentRunId: run.id,
  strategy: { type: 'previous_artifact', artifactRef: { id: 'art-0', uri: 'pkg://my-app/1.1.0' } },
  target: plan.target,
  risk: 'medium',
  reason: 'Prepared rollback if post-deploy checks fail',
});

// 6. Summarize
const report = summarizeDeployment({ run, plan, result, rollbackPlan });
console.log(report.summary);
```

## Safety rules

No deployment is valid without:

1. **Artifact reference** — what is being deployed
2. **Target environment** — where it is going
3. **Rollback strategy** or explicit no-rollback reason
4. **Verification evidence** — proof the artifact was verified
5. **Risk level** — assessed deployment risk

Additional guarantees:

- Successful results require a `deployedAt` timestamp
- Failed deployments must preserve failure details
- Rollback is modeled separately from deployment
- Provider integrations are stubbed; no real deployments occur yet

## Relationship to other repositories

**Consumes:** identity, contracts, events, repositories, build, testing, packages, environments, resources, qualification

**Produces:** DeploymentPlan, DeploymentRun, DeploymentResult, DeploymentTarget, RollbackPlan, DeploymentReport

**Future integrations:** releases, containers, terminal, workbench, engineering, provider-vercel, provider-github-actions, provider-docker

## Current limitations

- **No cloud provider integration** — provider adapters are interface stubs only
- **No server or UI** — library-only, consumed by other engineering machines
- **No persistence** — all state is in-memory; storage is a future concern
- **No real execution** — plans and runs are modeled and validated, not executed against infrastructure
- **No release announcements** — deployment records outcomes; releases owns communication

## Development

```bash
npm install
npm test
npm run build
npm run typecheck
npm run lint
npm audit
```

## Documentation

- [Deployment Model](docs/DEPLOYMENT_MODEL.md)
- [Deployment Plans](docs/DEPLOYMENT_PLAN.md)
- [Deployment Targets](docs/DEPLOYMENT_TARGETS.md)
- [Deployment Runs](docs/DEPLOYMENT_RUNS.md)
- [Rollback](docs/ROLLBACK.md)
- [Safety Model](docs/SAFETY_MODEL.md)
- [Provider Model](docs/PROVIDER_MODEL.md)
- [Non-Goals](docs/NON_GOALS.md)
- [Decisions](docs/DECISIONS.md)

## License

MIT
