import { describe, expect, it } from 'vitest';
import { createDeploymentPlan } from '../src/plan.js';
import { createDeploymentRun, transitionDeploymentRun, validateDeploymentRun } from '../src/run.js';
import { createDeploymentTarget } from '../src/target.js';
import type { CreateDeploymentPlanInput } from '../src/types.js';

const setup = () => {
  const planInput: CreateDeploymentPlanInput = {
    artifact: { id: 'art-1', uri: 'pkg://app/1.0.0' },
    target: { id: 'tgt-1', name: 'production', environmentRef: 'env://prod' },
    rollback: { strategy: { type: 'snapshot', snapshotId: 'snap-001' } },
    verification: {
      id: 'ver-1',
      source: 'testing',
      summary: 'Integration tests passed',
      passedAt: '2026-07-01T00:00:00.000Z',
    },
    risk: 'medium',
  };
  const plan = createDeploymentPlan(planInput);
  const target = createDeploymentTarget({
    environment: { ...planInput.target },
    provider: 'vercel',
  });
  return { plan, target };
};

describe('createDeploymentRun', () => {
  it('creates a run from a valid plan and matching target', () => {
    const { plan, target } = setup();
    const run = createDeploymentRun({ plan, target });
    expect(run.id).toMatch(/^run-/);
    expect(run.planId).toBe(plan.id);
    expect(run.targetId).toBe(target.id);
    expect(run.status).toBe('planned');
  });

  it('throws when plan and target environments do not match', () => {
    const { plan, target } = setup();
    target.environment = { ...target.environment, environmentRef: 'env://other' };
    expect(() => createDeploymentRun({ plan, target })).toThrow(/environment does not match/);
  });
});

describe('transitionDeploymentRun', () => {
  it('transitions through running to succeeded', () => {
    const { plan, target } = setup();
    let run = createDeploymentRun({ plan, target, status: 'ready' });
    run = transitionDeploymentRun(run, 'running');
    expect(run.startedAt).toBeTruthy();
    run = transitionDeploymentRun(run, 'succeeded');
    expect(run.status).toBe('succeeded');
    expect(run.completedAt).toBeTruthy();
  });

  it('requires failure details when transitioning to failed', () => {
    const { plan, target } = setup();
    const run = createDeploymentRun({ plan, target });
    expect(() => transitionDeploymentRun(run, 'failed')).toThrow(/failure details are required/);
  });

  it('preserves failure details on failed transition', () => {
    const { plan, target } = setup();
    let run = createDeploymentRun({ plan, target });
    run = transitionDeploymentRun(run, 'running');
    run = transitionDeploymentRun(run, 'failed', {
      failureDetails: {
        code: 'DEPLOY_TIMEOUT',
        message: 'Provider did not respond within timeout',
        occurredAt: '2026-07-01T01:00:00.000Z',
      },
    });
    expect(run.status).toBe('failed');
    expect(run.failureDetails?.code).toBe('DEPLOY_TIMEOUT');
  });
});

describe('validateDeploymentRun', () => {
  it('requires failure details for failed runs', () => {
    const { plan, target } = setup();
    const run = createDeploymentRun({ plan, target });
    const failedRun = { ...run, status: 'failed' as const };
    const result = validateDeploymentRun(failedRun);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.code === 'MISSING_FAILURE_DETAILS')).toBe(true);
  });
});
