import { describe, expect, it } from 'vitest';
import { createRollbackPlan, validateRollbackPlan } from '../src/rollback.js';

describe('createRollbackPlan', () => {
  it('creates a rollback plan separate from deployment', () => {
    const plan = createRollbackPlan({
      deploymentRunId: 'run-123',
      strategy: { type: 'previous_artifact', artifactRef: { id: 'art-0', uri: 'pkg://app/0.9.0' } },
      target: { id: 'tgt-1', name: 'production', environmentRef: 'env://prod' },
      risk: 'medium',
      reason: 'Health checks failed after deployment',
    });
    expect(plan.id).toMatch(/^rollback-/);
    expect(plan.deploymentRunId).toBe('run-123');
    expect(plan.strategy.type).toBe('previous_artifact');
  });
});

describe('validateRollbackPlan', () => {
  it('accepts a valid rollback plan', () => {
    const plan = createRollbackPlan({
      deploymentRunId: 'run-123',
      strategy: { type: 'provider_rollback', providerOperationId: 'op-456' },
      target: { id: 'tgt-1', name: 'production', environmentRef: 'env://prod' },
      risk: 'low',
      reason: 'Automated rollback triggered',
    });
    const result = validateRollbackPlan(plan);
    expect(result.valid).toBe(true);
  });

  it('rejects rollback plan without reason', () => {
    const plan = createRollbackPlan({
      deploymentRunId: 'run-123',
      strategy: { type: 'snapshot', snapshotId: 'snap-001' },
      target: { id: 'tgt-1', name: 'production', environmentRef: 'env://prod' },
      risk: 'low',
      reason: 'Valid reason',
    });
    plan.reason = '';
    const result = validateRollbackPlan(plan);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.code === 'MISSING_ROLLBACK_REASON')).toBe(true);
  });
});
