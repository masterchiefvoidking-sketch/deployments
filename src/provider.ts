import type {
  DeploymentPlan,
  DeploymentProvider,
  DeploymentRun,
  DeploymentTarget,
  ProviderDeployResult,
  ProviderPlanResult,
  ProviderRollbackResult,
  RollbackPlan,
  ValidationResult,
} from './types.js';
import { validateDeploymentTarget } from './target.js';
import { validationResult } from './internal.js';

/**
 * Provider adapter interface for future integrations.
 *
 * Implementations for Vercel, Netlify, GitHub Pages, Docker, local server,
 * static export, cloud VM, and custom providers will plug in here.
 * No real provider integrations are implemented in this baseline.
 */
export interface DeploymentProviderAdapter extends DeploymentProvider {
  validateTarget(target: DeploymentTarget): ValidationResult;
  plan(plan: DeploymentPlan): Promise<ProviderPlanResult>;
  deploy(run: DeploymentRun, plan: DeploymentPlan): Promise<ProviderDeployResult>;
  rollback(rollbackPlan: RollbackPlan): Promise<ProviderRollbackResult>;
}

/** Stub provider that validates targets but does not perform real deployments. */
export function createStubProvider(type: DeploymentProvider['type'], name: string): DeploymentProviderAdapter {
  return {
    type,
    name,
    validateTarget(target: DeploymentTarget): ValidationResult {
      return validateDeploymentTarget(target);
    },
    async plan(_plan: DeploymentPlan): Promise<ProviderPlanResult> {
      return {
        accepted: false,
        message: `Provider "${name}" is not integrated yet. Planning is stubbed.`,
      };
    },
    async deploy(_run: DeploymentRun, _plan: DeploymentPlan): Promise<ProviderDeployResult> {
      return {
        success: false,
        message: `Provider "${name}" is not integrated yet. Deployment is stubbed.`,
        failureDetails: {
          code: 'PROVIDER_NOT_INTEGRATED',
          message: `Provider "${name}" has no real integration in this baseline.`,
          occurredAt: new Date().toISOString(),
        },
      };
    },
    async rollback(_rollbackPlan: RollbackPlan): Promise<ProviderRollbackResult> {
      return {
        success: false,
        message: `Provider "${name}" is not integrated yet. Rollback is stubbed.`,
        failureDetails: {
          code: 'PROVIDER_NOT_INTEGRATED',
          message: `Provider "${name}" has no real integration in this baseline.`,
          occurredAt: new Date().toISOString(),
        },
      };
    },
  };
}

/** Registry of known provider types for documentation and validation. */
export const KNOWN_PROVIDER_TYPES = [
  'vercel',
  'netlify',
  'github-pages',
  'docker',
  'local-server',
  'static-export',
  'cloud-vm',
  'custom',
] as const;

/** Validate that a provider adapter implements the required interface shape. */
export function validateProviderAdapter(provider: DeploymentProvider): ValidationResult {
  const issues = [];

  if (!provider.type) {
    issues.push({ code: 'MISSING_PROVIDER_TYPE', message: 'Provider type is required', field: 'type' });
  } else if (!KNOWN_PROVIDER_TYPES.includes(provider.type as (typeof KNOWN_PROVIDER_TYPES)[number])) {
    issues.push({ code: 'UNKNOWN_PROVIDER_TYPE', message: 'Unknown provider type', field: 'type' });
  }

  if (!provider.name || provider.name.trim().length === 0) {
    issues.push({ code: 'MISSING_PROVIDER_NAME', message: 'Provider name is required', field: 'name' });
  }

  if (typeof provider.validateTarget !== 'function') {
    issues.push({ code: 'MISSING_VALIDATE_TARGET', message: 'validateTarget method is required', field: 'validateTarget' });
  }

  return validationResult(issues);
}
