import { generateId, nowIso, requireNonEmpty, requirePresent, validationResult } from './internal.js';
import type {
  CreateDeploymentPlanInput,
  DeploymentPlan,
  RollbackPolicy,
  ValidationIssue,
  ValidationResult,
} from './types.js';

function validateRollbackPolicy(rollback: RollbackPolicy | undefined): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!rollback) {
    issues.push({
      code: 'MISSING_ROLLBACK',
      message: 'Rollback strategy or explicit no-rollback reason is required',
      field: 'rollback',
    });
    return issues;
  }

  if ('noRollback' in rollback) {
    const reasonIssue = requireNonEmpty(
      rollback.noRollback.reason,
      'rollback.noRollback.reason',
      'MISSING_NO_ROLLBACK_REASON',
    );
    if (reasonIssue) {
      issues.push(reasonIssue);
    }
    if (!rollback.noRollback.explicit) {
      issues.push({
        code: 'ROLLBACK_NOT_EXPLICIT',
        message: 'No-rollback acknowledgment must be explicit',
        field: 'rollback.noRollback.explicit',
      });
    }
    return issues;
  }

  if ('strategy' in rollback) {
    const strategy = rollback.strategy;
    switch (strategy.type) {
      case 'previous_artifact': {
        const artifactIssues = validateArtifactReference(strategy.artifactRef, 'rollback.strategy.artifactRef');
        issues.push(...artifactIssues);
        break;
      }
      case 'snapshot': {
        const snapshotIssue = requireNonEmpty(
          strategy.snapshotId,
          'rollback.strategy.snapshotId',
          'MISSING_SNAPSHOT_ID',
        );
        if (snapshotIssue) issues.push(snapshotIssue);
        break;
      }
      case 'provider_rollback': {
        const opIssue = requireNonEmpty(
          strategy.providerOperationId,
          'rollback.strategy.providerOperationId',
          'MISSING_PROVIDER_OPERATION_ID',
        );
        if (opIssue) issues.push(opIssue);
        break;
      }
      case 'custom': {
        const descIssue = requireNonEmpty(
          strategy.description,
          'rollback.strategy.description',
          'MISSING_CUSTOM_ROLLBACK_DESCRIPTION',
        );
        if (descIssue) issues.push(descIssue);
        break;
      }
      default: {
        issues.push({
          code: 'UNKNOWN_ROLLBACK_STRATEGY',
          message: 'Unknown rollback strategy type',
          field: 'rollback.strategy',
        });
      }
    }
  }

  return issues;
}

function validateArtifactReference(
  artifact: CreateDeploymentPlanInput['artifact'] | undefined,
  prefix: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const artifactIssue = requirePresent(artifact, prefix, 'MISSING_ARTIFACT');
  if (artifactIssue) {
    issues.push(artifactIssue);
    return issues;
  }

  const idIssue = requireNonEmpty(artifact!.id, `${prefix}.id`, 'MISSING_ARTIFACT_ID');
  if (idIssue) issues.push(idIssue);

  const uriIssue = requireNonEmpty(artifact!.uri, `${prefix}.uri`, 'MISSING_ARTIFACT_URI');
  if (uriIssue) issues.push(uriIssue);

  return issues;
}

function validateVerificationEvidence(
  verification: CreateDeploymentPlanInput['verification'] | undefined,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const verificationIssue = requirePresent(verification, 'verification', 'MISSING_VERIFICATION');
  if (verificationIssue) {
    issues.push(verificationIssue);
    return issues;
  }

  const idIssue = requireNonEmpty(verification!.id, 'verification.id', 'MISSING_VERIFICATION_ID');
  if (idIssue) issues.push(idIssue);

  const sourceIssue = requireNonEmpty(verification!.source, 'verification.source', 'MISSING_VERIFICATION_SOURCE');
  if (sourceIssue) issues.push(sourceIssue);

  const summaryIssue = requireNonEmpty(verification!.summary, 'verification.summary', 'MISSING_VERIFICATION_SUMMARY');
  if (summaryIssue) issues.push(summaryIssue);

  const passedAtIssue = requireNonEmpty(verification!.passedAt, 'verification.passedAt', 'MISSING_VERIFICATION_PASSED_AT');
  if (passedAtIssue) issues.push(passedAtIssue);

  return issues;
}

function validateTargetEnvironment(
  target: CreateDeploymentPlanInput['target'] | undefined,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const targetIssue = requirePresent(target, 'target', 'MISSING_TARGET');
  if (targetIssue) {
    issues.push(targetIssue);
    return issues;
  }

  const idIssue = requireNonEmpty(target!.id, 'target.id', 'MISSING_TARGET_ID');
  if (idIssue) issues.push(idIssue);

  const nameIssue = requireNonEmpty(target!.name, 'target.name', 'MISSING_TARGET_NAME');
  if (nameIssue) issues.push(nameIssue);

  const envRefIssue = requireNonEmpty(target!.environmentRef, 'target.environmentRef', 'MISSING_ENVIRONMENT_REF');
  if (envRefIssue) issues.push(envRefIssue);

  return issues;
}

function validateRisk(risk: CreateDeploymentPlanInput['risk'] | undefined): ValidationIssue[] {
  const validRisks = ['low', 'medium', 'high', 'critical'] as const;
  if (!risk || !validRisks.includes(risk)) {
    return [{ code: 'MISSING_RISK', message: 'Risk level is required', field: 'risk' }];
  }
  return [];
}

/** Create a new deployment plan with a generated id and timestamp. */
export function createDeploymentPlan(input: CreateDeploymentPlanInput): DeploymentPlan {
  return {
    id: generateId('plan'),
    createdAt: nowIso(),
    artifact: input.artifact,
    target: input.target,
    rollback: input.rollback,
    verification: input.verification,
    risk: input.risk,
    provider: input.provider,
    metadata: input.metadata,
  };
}

/** Validate a deployment plan against safety rules. */
export function validateDeploymentPlan(plan: DeploymentPlan): ValidationResult {
  const issues: ValidationIssue[] = [
    ...validateArtifactReference(plan.artifact, 'artifact'),
    ...validateTargetEnvironment(plan.target),
    ...validateRollbackPolicy(plan.rollback),
    ...validateVerificationEvidence(plan.verification),
    ...validateRisk(plan.risk),
  ];

  return validationResult(issues);
}
