import { nowIso } from './internal.js';
import { validateDeploymentPlan } from './plan.js';
import { validateDeploymentResult } from './result.js';
import { validateDeploymentRun } from './run.js';
import { validateRollbackPlan } from './rollback.js';
import type {
  DeploymentPlan,
  DeploymentReport,
  DeploymentResult,
  DeploymentRun,
  RollbackPlan,
  SummarizeDeploymentInput,
  ValidationResult,
} from './types.js';

/** Validate all components of a deployment lifecycle together. */
export function validateDeploymentLifecycle(input: {
  plan: DeploymentPlan;
  run: DeploymentRun;
  result?: DeploymentResult;
  rollbackPlan?: RollbackPlan;
}): ValidationResult {
  const issues = [
    ...validateDeploymentPlan(input.plan).issues,
    ...validateDeploymentRun(input.run).issues,
  ];

  if (input.result) {
    issues.push(...validateDeploymentResult(input.result).issues);

    if (input.result.runId !== input.run.id) {
      issues.push({
        code: 'RESULT_RUN_MISMATCH',
        message: 'Result run id does not match deployment run id',
        field: 'result.runId',
      });
    }
  }

  if (input.rollbackPlan) {
    issues.push(...validateRollbackPlan(input.rollbackPlan).issues);

    if (input.rollbackPlan.deploymentRunId !== input.run.id) {
      issues.push({
        code: 'ROLLBACK_RUN_MISMATCH',
        message: 'Rollback plan deployment run id does not match deployment run id',
        field: 'rollbackPlan.deploymentRunId',
      });
    }
  }

  return { valid: issues.length === 0, issues };
}

/** Generate a human-readable summary of a deployment lifecycle. */
export function summarizeDeployment(input: SummarizeDeploymentInput): DeploymentReport {
  const { run, plan, result, rollbackPlan } = input;

  const lines: string[] = [
    `Deployment Run: ${run.id}`,
    `Plan: ${plan.id}`,
    `Status: ${result?.status ?? run.status}`,
    `Artifact: ${plan.artifact.uri}`,
    `Target: ${plan.target.name} (${plan.target.environmentRef})`,
    `Risk: ${plan.risk}`,
    `Verification: ${plan.verification.source} — ${plan.verification.summary}`,
  ];

  if ('strategy' in plan.rollback) {
    lines.push(`Rollback strategy: ${plan.rollback.strategy.type}`);
  } else {
    lines.push(`No rollback: ${plan.rollback.noRollback.reason}`);
  }

  if (result) {
    lines.push(`Result recorded: ${result.recordedAt}`);
    lines.push(`Summary: ${result.summary}`);
    if (result.failureDetails) {
      lines.push(`Failure: [${result.failureDetails.code}] ${result.failureDetails.message}`);
    }
  }

  if (rollbackPlan) {
    lines.push(`Rollback plan: ${rollbackPlan.id} (${rollbackPlan.strategy.type})`);
    lines.push(`Rollback reason: ${rollbackPlan.reason}`);
  }

  return {
    run,
    plan,
    result,
    rollbackPlan,
    summary: lines.join('\n'),
    generatedAt: nowIso(),
  };
}
