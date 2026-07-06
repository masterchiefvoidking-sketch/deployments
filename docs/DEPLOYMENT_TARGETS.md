# Deployment Targets

## Purpose

A `DeploymentTarget` binds a target environment (defined in the `environments` repository) to a provider-specific configuration. Targets answer: "where and how will this artifact be deployed?"

## Creating a target

```typescript
const target = createDeploymentTarget({
  environment: {
    id: 'env-staging',
    name: 'staging',
    environmentRef: 'env://staging',
  },
  provider: 'vercel',
  configuration: {
    projectId: 'prj_abc123',
    teamId: 'team_xyz',
  },
});
```

## Provider types

| Provider | Use case |
|----------|----------|
| `vercel` | Vercel-hosted applications |
| `netlify` | Netlify-hosted sites |
| `github-pages` | Static sites on GitHub Pages |
| `docker` | Container-based deployments |
| `local-server` | Local development servers |
| `static-export` | Static file exports to storage |
| `cloud-vm` | Virtual machine deployments |
| `custom` | Custom deployment mechanisms |

## Validation

`validateDeploymentTarget(target)` checks:

- Target id is present
- Environment id, name, and environmentRef are present
- Provider is a known provider type
- `createdAt` timestamp is present

## Environment vs. target

| Concept | Repository | Responsibility |
|---------|------------|----------------|
| Environment | `environments` | Defines what an environment is (name, type, constraints) |
| Deployment target | `deployment` | Binds environment to provider configuration |

Deployment does not define environments. It references them via `environmentRef` and adds provider-specific `configuration`.

## Matching plans to targets

When creating a deployment run, the plan's `target.environmentRef` must match the target's `environment.environmentRef`. This prevents deploying to the wrong environment.
