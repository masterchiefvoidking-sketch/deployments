# Provider Model

## Purpose

The provider model defines an adapter interface for future integrations with deployment platforms. No real provider integrations are implemented in this baseline — only the interface and stub implementations.

## Provider types

| Type | Platform |
|------|----------|
| `vercel` | Vercel |
| `netlify` | Netlify |
| `github-pages` | GitHub Pages |
| `docker` | Docker containers |
| `local-server` | Local development server |
| `static-export` | Static file export |
| `cloud-vm` | Cloud virtual machine |
| `custom` | Custom deployment mechanism |

## Adapter interface

```typescript
interface DeploymentProviderAdapter {
  type: DeploymentProviderType;
  name: string;

  validateTarget(target: DeploymentTarget): ValidationResult;
  plan(plan: DeploymentPlan): Promise<ProviderPlanResult>;
  deploy(run: DeploymentRun, plan: DeploymentPlan): Promise<ProviderDeployResult>;
  rollback(rollbackPlan: RollbackPlan): Promise<ProviderRollbackResult>;
}
```

### validateTarget

Check that a deployment target has valid configuration for this provider. Called before creating a run.

### plan

Pre-deployment planning (e.g., dry-run, resource estimation). Returns whether the provider accepts the deployment.

### deploy

Execute the deployment. Returns success/failure with provider operation id and deployed URI.

### rollback

Execute a rollback plan. Returns success/failure with provider operation id.

## Stub providers

`createStubProvider(type, name)` creates a provider that:

- Validates targets using standard validation
- Returns `accepted: false` for planning
- Returns `success: false` with `PROVIDER_NOT_INTEGRATED` for deploy and rollback

This allows testing the deployment lifecycle without real infrastructure.

## Future provider repositories

Each provider will get its own engineering machine repository:

| Repository | Provider |
|------------|----------|
| `provider-vercel` | Vercel |
| `provider-github-actions` | GitHub Actions |
| `provider-docker` | Docker |

These repositories will implement `DeploymentProviderAdapter` and be consumed by the `engineering` orchestration machine.

## Provider vs. deployment responsibilities

| Concern | Owner |
|---------|-------|
| Deployment plan validation | `deployment` |
| Provider-specific target validation | Provider adapter |
| Deployment lifecycle modeling | `deployment` |
| Actual infrastructure changes | Provider adapter |
| Rollback modeling | `deployment` |
| Actual rollback execution | Provider adapter |

## Integration pattern (future)

```
engineering machine
    ↓
deployment (plan, validate, record)
    ↓
provider-vercel (execute)
    ↓
Vercel API
```

The deployment machine never calls provider APIs directly. It models and validates; provider machines execute.
