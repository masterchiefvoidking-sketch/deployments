# Decisions

Architecture and design decisions for the `deployment` engineering machine.

## D-001: Model-first, no execution

**Decision:** Implement types, validation, and lifecycle functions without real provider execution.

**Rationale:** The deployment model must be stable before provider integrations are built. Model-first allows other engineering machines to depend on deployment types immediately.

**Consequences:** Provider adapters are stubs. Real deployments require future `provider-*` repositories.

## D-002: Rollback as separate entity

**Decision:** `RollbackPlan` is a distinct type, not embedded in `DeploymentRun`.

**Rationale:** Rollback is a separate decision with its own risk, reason, and timing. Conflating rollback with deployment obscures audit trails.

**Consequences:** Deployment plans declare rollback *strategy*; rollback plans declare rollback *execution*.

## D-003: Explicit no-rollback required

**Decision:** Deployments without rollback capability must declare an explicit no-rollback reason.

**Rationale:** Silent absence of rollback is a safety gap. Engineers must consciously acknowledge when rollback is not possible.

**Consequences:** `NoRollbackReason` type with `explicit: true` flag.

## D-004: Never silent success

**Decision:** `recordDeploymentResult()` requires `deployedAt` for success and `failureDetails` for failure.

**Rationale:** Ambiguous deployment outcomes are dangerous. Every result must be explicit about what happened and when.

**Consequences:** Cannot record a successful result without a deployment timestamp.

## D-005: Verification evidence required

**Decision:** Every deployment plan must include verification evidence from testing or qualification.

**Rationale:** Deploying unverified artifacts violates the core safety model. Evidence creates an audit chain from test → qualify → deploy.

**Consequences:** Plans without verification evidence fail validation.

## D-006: Environment references, not definitions

**Decision:** Deployment references environments via `environmentRef` string; it does not define environments.

**Rationale:** Environment management is `environments`'s responsibility. Deployment consumes environment definitions.

**Consequences:** `TargetEnvironment` is a lightweight reference type, not a full environment model.

## D-007: TypeScript, no UI, no server

**Decision:** TypeScript library with Vitest tests. No UI, no server, no cloud dependencies.

**Rationale:** Consistent with other engineering machines. Deployment is consumed as a library, not run as a service.

**Consequences:** All operations are synchronous/in-memory except provider adapter methods (async for future compatibility).

## D-008: Provider adapter interface

**Decision:** Define `DeploymentProviderAdapter` interface with plan/deploy/rollback methods. Implement stubs only.

**Rationale:** Future provider repositories need a stable contract. Defining the interface now prevents rework when integrations are built.

**Consequences:** Eight provider types declared; none implemented.

## D-009: Risk level on plans and rollbacks

**Decision:** Both `DeploymentPlan` and `RollbackPlan` require a risk level.

**Rationale:** Risk assessment is a safety input, not just metadata. Rollback can be riskier than the original deployment (e.g., data loss).

**Consequences:** Four risk levels: `low`, `medium`, `high`, `critical`.

## D-010: Generated IDs with prefixes

**Decision:** IDs are generated with type prefixes (`plan-`, `run-`, `target-`, `rollback-`).

**Rationale:** Prefixed IDs aid debugging and log correlation without requiring a central ID service.

**Consequences:** IDs are not UUIDs; they include timestamp and random suffix.

## D-011: ISO timestamps everywhere

**Decision:** All timestamps use ISO 8601 strings.

**Rationale:** Consistent, human-readable, timezone-aware timestamps across all engineering machines.

**Consequences:** No numeric epoch timestamps in the model.

## D-012: Validation returns issues, not throws

**Decision:** Validation functions return `ValidationResult` with issues array. Creation functions throw on invalid input.

**Rationale:** Validation is inspectable (callers can check issues). Creation enforces invariants (callers get exceptions for programmer errors).

**Consequences:** Two error patterns: `validate*()` returns issues; `create*()` throws.
