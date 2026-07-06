# Baseline Result — deployment

**Date:** 2026-07-06  
**Branch:** `cursor/deployment-machine-089f`  
**Status:** Baseline complete

## What was built

The `deployment` engineering machine — a TypeScript library that models, validates, and records the movement of verified software artifacts into target environments.

### Source modules (`src/`)

| Module | Purpose |
|--------|---------|
| `types.ts` | Core types: DeploymentPlan, DeploymentTarget, DeploymentRun, DeploymentResult, RollbackPlan, DeploymentProvider, statuses, risk levels |
| `plan.ts` | `createDeploymentPlan()`, `validateDeploymentPlan()` |
| `target.ts` | `createDeploymentTarget()`, `validateDeploymentTarget()` |
| `run.ts` | `createDeploymentRun()`, `transitionDeploymentRun()`, `validateDeploymentRun()` |
| `result.ts` | `recordDeploymentResult()`, `validateDeploymentResult()` |
| `rollback.ts` | `createRollbackPlan()`, `validateRollbackPlan()` |
| `provider.ts` | Provider adapter interface, stub providers, `KNOWN_PROVIDER_TYPES` |
| `validate.ts` | `summarizeDeployment()`, `validateDeploymentLifecycle()` |
| `index.ts` | Public API exports |

### Tests (`tests/`)

7 test files, 31 tests covering all core functions and safety rules.

### Documentation (`docs/`)

- `DEPLOYMENT_MODEL.md` — entity overview and lifecycle
- `DEPLOYMENT_PLAN.md` — plan creation and validation
- `DEPLOYMENT_TARGETS.md` — target binding and provider types
- `DEPLOYMENT_RUNS.md` — run lifecycle and transitions
- `ROLLBACK.md` — separate rollback modeling
- `SAFETY_MODEL.md` — required fields and failure handling
- `PROVIDER_MODEL.md` — adapter interface for future integrations
- `NON_GOALS.md` — explicit scope boundaries
- `DECISIONS.md` — 12 architecture decisions (D-001 through D-012)

## Exact verification results

```
=== npm test ===
 Test Files  7 passed (7)
      Tests  31 passed (31)
   Duration  489ms

=== npm run build ===
> tsc
(exit 0)

=== npm run typecheck ===
> tsc --noEmit
(exit 0)

=== npm run lint ===
> eslint src tests
(exit 0, 0 errors)

=== npm audit ===
found 0 vulnerabilities
```

All five quality checks pass.

## Safety rules implemented

1. No deployment without artifact reference
2. No deployment without target environment
3. No deployment without rollback strategy or explicit no-rollback reason
4. No deployment without verification evidence
5. No deployment without risk level
6. Never silently mark deployment successful (`deployedAt` required for success)
7. Failed deployments preserve failure details (code, message, occurredAt)
8. Rollback modeled separately from deployment (`RollbackPlan` is distinct entity)

## Known limitations

- **No provider integrations** — adapter interface defined; all providers are stubs returning `PROVIDER_NOT_INTEGRATED`
- **No persistence** — all state is in-memory; no database or file storage
- **No server or UI** — library-only, consumed by other engineering machines
- **No real execution** — plans and runs are modeled and validated, not executed against infrastructure
- **No event emission** — does not yet publish to the `events` repository
- **No identity integration** — does not yet consume `identity` for actor attribution
- **No contract validation** — does not yet validate against `contracts` schemas
- **IDs are local** — generated with timestamp + random suffix, not globally unique across machines

## What was intentionally excluded

| Excluded | Reason | Future owner |
|----------|--------|--------------|
| Build system | Out of scope | `build` |
| Testing framework | Out of scope | `testing` |
| Package management | Out of scope | `packages` |
| Environment definitions | Out of scope | `environments` |
| Release announcements | Out of scope | `releases` |
| CI orchestration | Out of scope | CI providers |
| Cloud provider APIs | Deferred | `provider-vercel`, `provider-docker`, etc. |
| Container runtime | Out of scope | `containers` |
| Persistence layer | Deferred | `events`, storage integration |
| UI / CLI / terminal | Out of scope | `terminal`, `workbench` |
| Full pipeline orchestration | Out of scope | `engineering` |

## Next recommended engineering machine

**`provider-vercel`** — First real provider integration implementing `DeploymentProviderAdapter` for Vercel deployments.

Rationale:
- Vercel is a common deployment target in the personal digital ecosystem
- The provider adapter interface is defined and ready for implementation
- A real provider integration validates the deployment model against actual infrastructure
- Stub providers prove the interface works; a real provider proves the model works

Alternative candidates:
- **`engineering`** — orchestration machine that wires build → test → package → qualify → deploy
- **`releases`** — release announcement machine that consumes deployment results
- **`events`** — event emission for deployment lifecycle events

## File inventory

```
deployment/
├── README.md
├── package.json
├── tsconfig.json
├── tsconfig.eslint.json
├── eslint.config.js
├── vitest.config.ts
├── .gitignore
├── docs/
│   ├── DEPLOYMENT_MODEL.md
│   ├── DEPLOYMENT_PLAN.md
│   ├── DEPLOYMENT_TARGETS.md
│   ├── DEPLOYMENT_RUNS.md
│   ├── ROLLBACK.md
│   ├── SAFETY_MODEL.md
│   ├── PROVIDER_MODEL.md
│   ├── NON_GOALS.md
│   ├── DECISIONS.md
│   └── repair/
│       └── BASELINE_RESULT.md
├── src/
│   ├── types.ts
│   ├── internal.ts
│   ├── plan.ts
│   ├── target.ts
│   ├── run.ts
│   ├── result.ts
│   ├── rollback.ts
│   ├── provider.ts
│   ├── validate.ts
│   └── index.ts
└── tests/
    ├── plan.test.ts
    ├── target.test.ts
    ├── run.test.ts
    ├── result.test.ts
    ├── rollback.test.ts
    ├── provider.test.ts
    └── validate.test.ts
```
