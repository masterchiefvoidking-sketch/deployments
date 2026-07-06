import { generateId, nowIso, requireNonEmpty, requirePresent, validationResult } from './internal.js';
import type {
  CreateRollbackPlanInput,
  RollbackPlan,
  RollbackStrategy,
  ValidationIssue,
  ValidationResult,
} from './types.js';

function validateRollbackStrategy(strategy: RollbackStrategy | undefined): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const strategyIssue = requirePresent(strategy, 'strategy', 'MISSING_ROLLBACK_STRATEGY');
  if (strategyIssue) {
    issues.push(strategyIssue);
    return issues;
  }

  switch (strategy!.type) {
    case 'previous_artifact': {
      const idIssue = requireNonEmpty(strategy!.artifactRef.id, 'strategy.artifactRef.id', 'MISSING_ARTIFACT_ID');
      if (idIssue) issues.push(idIssue);
      const uriIssue = requireNonEmpty(strategy!.artifactRef.uri, 'strategy.artifactRef.uri', 'MISSING_ARTIFACT_URI');
      if (uriIssue) issues.push(uriIssue);
      break;
    }
    case 'snapshot': {
      const snapshotIssue = requireNonEmpty(strategy!.snapshotId, 'strategy.snapshotId', 'MISSING_SNAPSHOT_ID');
      if (snapshotIssue) issues.push(snapshotIssue);
      break;
    }
    case 'provider_rollback': {
      const opIssue = requireNonEmpty(
        strategy!.providerOperationId,
        'strategy.providerOperationId',
        'MISSING_PROVIDER_OPERATION_ID',
      );
      if (opIssue) issues.push(opIssue);
      break;
    }
    case 'custom': {
      const descIssue = requireNonEmpty(strategy!.description, 'strategy.description', 'MISSING_CUSTOM_DESCRIPTION');
      if (descIssue) issues.push(descIssue);
      break;
    }
    default: {
      issues.push({ code: 'UNKNOWN_STRATEGY', message: 'Unknown rollback strategy type', field: 'strategy' });
    }
  }

  return issues;
}

/** Create a rollback plan modeled separately from the original deployment. */
export function createRollbackPlan(input: CreateRollbackPlanInput): RollbackPlan {
  return {
    id: generateId('rollback'),
    deploymentRunId: input.deploymentRunId,
    strategy: input.strategy,
    target: input.target,
    risk: input.risk,
    createdAt: nowIso(),
    reason: input.reason,
  };
}

/** Validate a rollback plan. */
export function validateRollbackPlan(plan: RollbackPlan): ValidationResult {
  const issues: ValidationIssue[] = [];

  const idIssue = requireNonEmpty(plan.id, 'id', 'MISSING_ROLLBACK_PLAN_ID');
  if (idIssue) issues.push(idIssue);

  const runIdIssue = requireNonEmpty(plan.deploymentRunId, 'deploymentRunId', 'MISSING_DEPLOYMENT_RUN_ID');
  if (runIdIssue) issues.push(runIdIssue);

  issues.push(...validateRollbackStrategy(plan.strategy));

  const targetIdIssue = requireNonEmpty(plan.target.id, 'target.id', 'MISSING_TARGET_ID');
  if (targetIdIssue) issues.push(targetIdIssue);

  const targetNameIssue = requireNonEmpty(plan.target.name, 'target.name', 'MISSING_TARGET_NAME');
  if (targetNameIssue) issues.push(targetNameIssue);

  const envRefIssue = requireNonEmpty(plan.target.environmentRef, 'target.environmentRef', 'MISSING_ENVIRONMENT_REF');
  if (envRefIssue) issues.push(envRefIssue);

  const reasonIssue = requireNonEmpty(plan.reason, 'reason', 'MISSING_ROLLBACK_REASON');
  if (reasonIssue) issues.push(reasonIssue);

  const validRisks = ['low', 'medium', 'high', 'critical'] as const;
  if (!validRisks.includes(plan.risk)) {
    issues.push({ code: 'MISSING_RISK', message: 'Risk level is required', field: 'risk' });
  }

  const createdAtIssue = requireNonEmpty(plan.createdAt, 'createdAt', 'MISSING_CREATED_AT');
  if (createdAtIssue) issues.push(createdAtIssue);

  return validationResult(issues);
}
