import { generateId, nowIso, requireNonEmpty, requirePresent, validationResult } from './internal.js';
import type {
  CreateDeploymentTargetInput,
  DeploymentTarget,
  DeploymentProviderType,
  ValidationIssue,
  ValidationResult,
} from './types.js';

const VALID_PROVIDERS: DeploymentProviderType[] = [
  'vercel',
  'netlify',
  'github-pages',
  'docker',
  'local-server',
  'static-export',
  'cloud-vm',
  'custom',
];

/** Create a deployment target binding an environment to a provider. */
export function createDeploymentTarget(input: CreateDeploymentTargetInput): DeploymentTarget {
  return {
    id: generateId('target'),
    environment: input.environment,
    provider: input.provider,
    configuration: input.configuration ?? {},
    createdAt: nowIso(),
  };
}

/** Validate a deployment target. */
export function validateDeploymentTarget(target: DeploymentTarget): ValidationResult {
  const issues: ValidationIssue[] = [];

  const idIssue = requireNonEmpty(target.id, 'id', 'MISSING_TARGET_ID');
  if (idIssue) issues.push(idIssue);

  const envIssue = requirePresent(target.environment, 'environment', 'MISSING_ENVIRONMENT');
  if (envIssue) {
    issues.push(envIssue);
  } else {
    const envIdIssue = requireNonEmpty(target.environment.id, 'environment.id', 'MISSING_ENVIRONMENT_ID');
    if (envIdIssue) issues.push(envIdIssue);

    const envNameIssue = requireNonEmpty(target.environment.name, 'environment.name', 'MISSING_ENVIRONMENT_NAME');
    if (envNameIssue) issues.push(envNameIssue);

    const envRefIssue = requireNonEmpty(
      target.environment.environmentRef,
      'environment.environmentRef',
      'MISSING_ENVIRONMENT_REF',
    );
    if (envRefIssue) issues.push(envRefIssue);
  }

  if (!VALID_PROVIDERS.includes(target.provider)) {
    issues.push({
      code: 'INVALID_PROVIDER',
      message: `Provider must be one of: ${VALID_PROVIDERS.join(', ')}`,
      field: 'provider',
    });
  }

  const createdAtIssue = requireNonEmpty(target.createdAt, 'createdAt', 'MISSING_CREATED_AT');
  if (createdAtIssue) issues.push(createdAtIssue);

  return validationResult(issues);
}
