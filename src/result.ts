import { nowIso, requireNonEmpty, validationResult } from './internal.js';
import { validateDeploymentPlan } from './plan.js';
import type {
  DeploymentResult,
  DeploymentStatus,
  RecordDeploymentResultInput,
  ValidationIssue,
  ValidationResult,
} from './types.js';

const TERMINAL_STATUSES: DeploymentStatus[] = ['succeeded', 'failed', 'rolled_back', 'cancelled'];

/** Record the outcome of a deployment run. Never silently marks success. */
export function recordDeploymentResult(input: RecordDeploymentResultInput): DeploymentResult {
  const planValidation = validateDeploymentPlan(input.plan);
  if (!planValidation.valid) {
    throw new Error(
      `Cannot record deployment result: plan validation failed: ${planValidation.issues.map((i) => i.message).join('; ')}`,
    );
  }

  if (input.run.planId !== input.plan.id) {
    throw new Error('Cannot record deployment result: run plan id does not match plan');
  }

  if (!TERMINAL_STATUSES.includes(input.status)) {
    throw new Error(
      `Cannot record deployment result: status must be terminal (${TERMINAL_STATUSES.join(', ')})`,
    );
  }

  if (input.status === 'succeeded' && !input.deployedAt) {
    throw new Error('Cannot record successful deployment: deployedAt timestamp is required');
  }

  if (input.status === 'failed' && !input.failureDetails) {
    throw new Error('Cannot record failed deployment: failure details are required');
  }

  const result: DeploymentResult = {
    runId: input.run.id,
    status: input.status,
    deployedAt: input.deployedAt,
    artifactUri: input.plan.artifact.uri,
    targetEnvironment: input.plan.target.environmentRef,
    evidence: input.plan.verification,
    risk: input.plan.risk,
    failureDetails: input.failureDetails,
    summary: input.summary,
    recordedAt: nowIso(),
  };

  const validation = validateDeploymentResult(result);
  if (!validation.valid) {
    throw new Error(
      `Cannot record deployment result: result validation failed: ${validation.issues.map((i) => i.message).join('; ')}`,
    );
  }

  return result;
}

/** Validate a recorded deployment result. */
export function validateDeploymentResult(result: DeploymentResult): ValidationResult {
  const issues: ValidationIssue[] = [];

  const runIdIssue = requireNonEmpty(result.runId, 'runId', 'MISSING_RUN_ID');
  if (runIdIssue) issues.push(runIdIssue);

  const artifactUriIssue = requireNonEmpty(result.artifactUri, 'artifactUri', 'MISSING_ARTIFACT_URI');
  if (artifactUriIssue) issues.push(artifactUriIssue);

  const targetIssue = requireNonEmpty(result.targetEnvironment, 'targetEnvironment', 'MISSING_TARGET_ENVIRONMENT');
  if (targetIssue) issues.push(targetIssue);

  const summaryIssue = requireNonEmpty(result.summary, 'summary', 'MISSING_SUMMARY');
  if (summaryIssue) issues.push(summaryIssue);

  const recordedAtIssue = requireNonEmpty(result.recordedAt, 'recordedAt', 'MISSING_RECORDED_AT');
  if (recordedAtIssue) issues.push(recordedAtIssue);

  if (!result.evidence) {
    issues.push({ code: 'MISSING_EVIDENCE', message: 'Verification evidence is required', field: 'evidence' });
  } else {
    const evidenceIdIssue = requireNonEmpty(result.evidence.id, 'evidence.id', 'MISSING_EVIDENCE_ID');
    if (evidenceIdIssue) issues.push(evidenceIdIssue);
  }

  if (!result.risk) {
    issues.push({ code: 'MISSING_RISK', message: 'Risk level is required', field: 'risk' });
  }

  if (result.status === 'succeeded') {
    if (!result.deployedAt) {
      issues.push({
        code: 'MISSING_DEPLOYED_AT',
        message: 'Successful deployments must include deployedAt timestamp',
        field: 'deployedAt',
      });
    }
    if (result.failureDetails) {
      issues.push({
        code: 'SUCCESS_WITH_FAILURE_DETAILS',
        message: 'Successful deployments must not include failure details',
        field: 'failureDetails',
      });
    }
  }

  if (result.status === 'failed') {
    if (!result.failureDetails) {
      issues.push({
        code: 'MISSING_FAILURE_DETAILS',
        message: 'Failed deployments must preserve failure details',
        field: 'failureDetails',
      });
    } else {
      const codeIssue = requireNonEmpty(result.failureDetails.code, 'failureDetails.code', 'MISSING_FAILURE_CODE');
      if (codeIssue) issues.push(codeIssue);
      const messageIssue = requireNonEmpty(result.failureDetails.message, 'failureDetails.message', 'MISSING_FAILURE_MESSAGE');
      if (messageIssue) issues.push(messageIssue);
    }
  }

  return validationResult(issues);
}
