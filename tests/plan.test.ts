import { describe, expect, it } from 'vitest';
import { createDeploymentPlan, validateDeploymentPlan } from '../src/plan.js';
import type { CreateDeploymentPlanInput } from '../src/types.js';

const validInput = (): CreateDeploymentPlanInput => ({
  artifact: { id: 'art-1', uri: 'pkg://app/1.0.0', digest: 'sha256:abc' },
  target: { id: 'tgt-1', name: 'production', environmentRef: 'env://prod' },
  rollback: { strategy: { type: 'previous_artifact', artifactRef: { id: 'art-0', uri: 'pkg://app/0.9.0' } } },
  verification: {
    id: 'ver-1',
    source: 'qualification',
    summary: 'All checks passed',
    passedAt: '2026-07-01T00:00:00.000Z',
  },
  risk: 'low',
});

describe('createDeploymentPlan', () => {
  it('creates a plan with generated id and timestamp', () => {
    const plan = createDeploymentPlan(validInput());
    expect(plan.id).toMatch(/^plan-/);
    expect(plan.createdAt).toBeTruthy();
    expect(plan.artifact.uri).toBe('pkg://app/1.0.0');
    expect(plan.risk).toBe('low');
  });
});

describe('validateDeploymentPlan', () => {
  it('accepts a valid plan', () => {
    const plan = createDeploymentPlan(validInput());
    const result = validateDeploymentPlan(plan);
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('rejects plan without artifact reference', () => {
    const input = validInput();
    input.artifact = { id: '', uri: '' };
    const plan = createDeploymentPlan(input);
    const result = validateDeploymentPlan(plan);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.code === 'MISSING_ARTIFACT_ID')).toBe(true);
  });

  it('rejects plan without target environment', () => {
    const input = validInput();
    input.target = { id: '', name: '', environmentRef: '' };
    const plan = createDeploymentPlan(input);
    const result = validateDeploymentPlan(plan);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.field?.startsWith('target'))).toBe(true);
  });

  it('rejects plan without rollback strategy or explicit reason', () => {
    const plan = createDeploymentPlan({
      ...validInput(),
      rollback: undefined as unknown as CreateDeploymentPlanInput['rollback'],
    });
    const result = validateDeploymentPlan(plan);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.code === 'MISSING_ROLLBACK')).toBe(true);
  });

  it('accepts explicit no-rollback reason', () => {
    const plan = createDeploymentPlan({
      ...validInput(),
      rollback: { noRollback: { explicit: true, reason: 'Ephemeral preview environment' } },
    });
    const result = validateDeploymentPlan(plan);
    expect(result.valid).toBe(true);
  });

  it('rejects plan without verification evidence', () => {
    const input = validInput();
    input.verification = { id: '', source: '', summary: '', passedAt: '' };
    const plan = createDeploymentPlan(input);
    const result = validateDeploymentPlan(plan);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.field?.startsWith('verification'))).toBe(true);
  });

  it('rejects plan without risk level', () => {
    const plan = createDeploymentPlan({
      ...validInput(),
      risk: undefined as unknown as CreateDeploymentPlanInput['risk'],
    });
    const result = validateDeploymentPlan(plan);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.code === 'MISSING_RISK')).toBe(true);
  });
});
