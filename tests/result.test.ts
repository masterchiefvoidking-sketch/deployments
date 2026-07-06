import { describe, expect, it } from 'vitest';
import { createDeploymentPlan } from '../src/plan.js';
import { recordDeploymentResult, validateDeploymentResult } from '../src/result.js';
import { createDeploymentRun } from '../src/run.js';
import { createDeploymentTarget } from '../src/target.js';
import type { CreateDeploymentPlanInput } from '../src/types.js';

const setup = () => {
  const planInput: CreateDeploymentPlanInput = {
    artifact: { id: 'art-1', uri: 'pkg://app/1.0.0' },
    target: { id: 'tgt-1', name: 'production', environmentRef: 'env://prod' },
    rollback: { strategy: { type: 'custom', description: 'Manual revert procedure' } },
    verification: {
      id: 'ver-1',
      source: 'qualification',
      summary: 'Qualified for production',
      passedAt: '2026-07-01T00:00:00.000Z',
    },
    risk: 'high',
  };
  const plan = createDeploymentPlan(planInput);
  const target = createDeploymentTarget({ environment: planInput.target, provider: 'vercel' });
  const run = createDeploymentRun({ plan, target });
  return { plan, run };
};

describe('recordDeploymentResult', () => {
  it('records a successful deployment with deployedAt', () => {
    const { plan, run } = setup();
    const result = recordDeploymentResult({
      run,
      plan,
      status: 'succeeded',
      summary: 'Deployed to production successfully',
      deployedAt: '2026-07-01T02:00:00.000Z',
    });
    expect(result.status).toBe('succeeded');
    expect(result.deployedAt).toBeTruthy();
    expect(result.evidence.id).toBe('ver-1');
    expect(result.risk).toBe('high');
  });

  it('never silently marks success without deployedAt', () => {
    const { plan, run } = setup();
    expect(() =>
      recordDeploymentResult({
        run,
        plan,
        status: 'succeeded',
        summary: 'Deployed',
      }),
    ).toThrow(/deployedAt timestamp is required/);
  });

  it('requires failure details for failed deployments', () => {
    const { plan, run } = setup();
    expect(() =>
      recordDeploymentResult({
        run,
        plan,
        status: 'failed',
        summary: 'Deployment failed',
      }),
    ).toThrow(/failure details are required/);
  });

  it('preserves failure details on failed result', () => {
    const { plan, run } = setup();
    const result = recordDeploymentResult({
      run,
      plan,
      status: 'failed',
      summary: 'Deployment failed during rollout',
      failureDetails: {
        code: 'HEALTH_CHECK_FAILED',
        message: 'New revision did not pass health checks',
        occurredAt: '2026-07-01T02:00:00.000Z',
      },
    });
    expect(result.failureDetails?.code).toBe('HEALTH_CHECK_FAILED');
  });
});

describe('validateDeploymentResult', () => {
  it('rejects successful result with failure details', () => {
    const { plan, run } = setup();
    const result = recordDeploymentResult({
      run,
      plan,
      status: 'succeeded',
      summary: 'OK',
      deployedAt: '2026-07-01T02:00:00.000Z',
    });
    result.failureDetails = {
      code: 'ERR',
      message: 'Should not be here',
      occurredAt: '2026-07-01T02:00:00.000Z',
    };
    const validation = validateDeploymentResult(result);
    expect(validation.valid).toBe(false);
    expect(validation.issues.some((i) => i.code === 'SUCCESS_WITH_FAILURE_DETAILS')).toBe(true);
  });
});
