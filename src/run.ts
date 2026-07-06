import { generateId, nowIso, validationResult } from './internal.js';
import { validateDeploymentPlan } from './plan.js';
import { validateDeploymentTarget } from './target.js';
import type {
  CreateDeploymentRunInput,
  DeploymentRun,
  DeploymentStatus,
  ValidationResult,
} from './types.js';

const INITIAL_STATUSES: DeploymentStatus[] = ['planned', 'ready'];

/** Create a deployment run from a validated plan and target. */
export function createDeploymentRun(input: CreateDeploymentRunInput): DeploymentRun {
  const planValidation = validateDeploymentPlan(input.plan);
  if (!planValidation.valid) {
    throw new Error(
      `Cannot create deployment run: plan validation failed: ${planValidation.issues.map((i) => i.message).join('; ')}`,
    );
  }

  const targetValidation = validateDeploymentTarget(input.target);
  if (!targetValidation.valid) {
    throw new Error(
      `Cannot create deployment run: target validation failed: ${targetValidation.issues.map((i) => i.message).join('; ')}`,
    );
  }

  if (input.plan.target.environmentRef !== input.target.environment.environmentRef) {
    throw new Error(
      'Cannot create deployment run: plan target environment does not match deployment target environment',
    );
  }

  const status = input.status ?? 'planned';
  if (!INITIAL_STATUSES.includes(status)) {
    throw new Error(`Cannot create deployment run: initial status must be one of: ${INITIAL_STATUSES.join(', ')}`);
  }

  return {
    id: generateId('run'),
    planId: input.plan.id,
    targetId: input.target.id,
    status,
    metadata: {},
  };
}

/** Validate a deployment run. */
export function validateDeploymentRun(run: DeploymentRun): ValidationResult {
  const issues = [];

  if (!run.id || run.id.trim().length === 0) {
    issues.push({ code: 'MISSING_RUN_ID', message: 'Run id is required', field: 'id' });
  }
  if (!run.planId || run.planId.trim().length === 0) {
    issues.push({ code: 'MISSING_PLAN_ID', message: 'Plan id is required', field: 'planId' });
  }
  if (!run.targetId || run.targetId.trim().length === 0) {
    issues.push({ code: 'MISSING_TARGET_ID', message: 'Target id is required', field: 'targetId' });
  }

  const validStatuses: DeploymentStatus[] = [
    'planned',
    'ready',
    'running',
    'succeeded',
    'failed',
    'rolled_back',
    'cancelled',
  ];
  if (!validStatuses.includes(run.status)) {
    issues.push({ code: 'INVALID_STATUS', message: 'Invalid deployment status', field: 'status' });
  }

  if (run.status === 'failed' && !run.failureDetails) {
    issues.push({
      code: 'MISSING_FAILURE_DETAILS',
      message: 'Failed deployments must preserve failure details',
      field: 'failureDetails',
    });
  }

  if (run.failureDetails) {
    if (!run.failureDetails.code || run.failureDetails.code.trim().length === 0) {
      issues.push({ code: 'MISSING_FAILURE_CODE', message: 'Failure code is required', field: 'failureDetails.code' });
    }
    if (!run.failureDetails.message || run.failureDetails.message.trim().length === 0) {
      issues.push({
        code: 'MISSING_FAILURE_MESSAGE',
        message: 'Failure message is required',
        field: 'failureDetails.message',
      });
    }
    if (!run.failureDetails.occurredAt || run.failureDetails.occurredAt.trim().length === 0) {
      issues.push({
        code: 'MISSING_FAILURE_TIMESTAMP',
        message: 'Failure timestamp is required',
        field: 'failureDetails.occurredAt',
      });
    }
  }

  return validationResult(issues);
}

/** Transition a deployment run to a new status, preserving failure details on failure. */
export function transitionDeploymentRun(
  run: DeploymentRun,
  status: DeploymentStatus,
  options?: { failureDetails?: DeploymentRun['failureDetails']; completedAt?: string },
): DeploymentRun {
  const updated: DeploymentRun = {
    ...run,
    status,
    completedAt: options?.completedAt ?? (['succeeded', 'failed', 'rolled_back', 'cancelled'].includes(status) ? nowIso() : run.completedAt),
  };

  if (status === 'running' && !run.startedAt) {
    updated.startedAt = nowIso();
  }

  if (status === 'failed') {
    if (!options?.failureDetails) {
      throw new Error('Cannot transition to failed: failure details are required');
    }
    updated.failureDetails = options.failureDetails;
  }

  const validation = validateDeploymentRun(updated);
  if (!validation.valid) {
    throw new Error(
      `Invalid deployment run transition: ${validation.issues.map((i) => i.message).join('; ')}`,
    );
  }

  return updated;
}
