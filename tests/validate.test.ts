import { describe, expect, it } from 'vitest';
import { createDeploymentPlan } from '../src/plan.js';
import { recordDeploymentResult } from '../src/result.js';
import { createDeploymentRun, transitionDeploymentRun } from '../src/run.js';
import { createRollbackPlan } from '../src/rollback.js';
import { createDeploymentTarget } from '../src/target.js';
import { summarizeDeployment, validateDeploymentLifecycle } from '../src/validate.js';
import type { CreateDeploymentPlanInput } from '../src/types.js';

const fullLifecycle = () => {
  const planInput: CreateDeploymentPlanInput = {
    artifact: { id: 'art-1', uri: 'pkg://app/1.0.0' },
    target: { id: 'tgt-1', name: 'production', environmentRef: 'env://prod' },
    rollback: { strategy: { type: 'previous_artifact', artifactRef: { id: 'art-0', uri: 'pkg://app/0.9.0' } } },
    verification: {
      id: 'ver-1',
      source: 'qualification',
      summary: 'Production qualified',
      passedAt: '2026-07-01T00:00:00.000Z',
    },
    risk: 'medium',
  };
  const plan = createDeploymentPlan(planInput);
  const target = createDeploymentTarget({ environment: planInput.target, provider: 'vercel' });
  let run = createDeploymentRun({ plan, target, status: 'ready' });
  run = transitionDeploymentRun(run, 'running');
  run = transitionDeploymentRun(run, 'succeeded');
  const result = recordDeploymentResult({
    run,
    plan,
    status: 'succeeded',
    summary: 'Deployed successfully',
    deployedAt: '2026-07-01T02:00:00.000Z',
  });
  const rollbackPlan = createRollbackPlan({
    deploymentRunId: run.id,
    strategy: { type: 'previous_artifact', artifactRef: { id: 'art-0', uri: 'pkg://app/0.9.0' } },
    target: planInput.target,
    risk: 'medium',
    reason: 'Prepared rollback if issues detected',
  });
  return { plan, run, result, rollbackPlan };
};

describe('summarizeDeployment', () => {
  it('generates a readable deployment report', () => {
    const { plan, run, result, rollbackPlan } = fullLifecycle();
    const report = summarizeDeployment({ run, plan, result, rollbackPlan });
    expect(report.summary).toContain(run.id);
    expect(report.summary).toContain(plan.artifact.uri);
    expect(report.summary).toContain('Rollback plan');
    expect(report.generatedAt).toBeTruthy();
  });
});

describe('validateDeploymentLifecycle', () => {
  it('validates a complete deployment lifecycle', () => {
    const { plan, run, result, rollbackPlan } = fullLifecycle();
    const validation = validateDeploymentLifecycle({ plan, run, result, rollbackPlan });
    expect(validation.valid).toBe(true);
  });

  it('detects mismatched result run id', () => {
    const { plan, run, result } = fullLifecycle();
    result.runId = 'wrong-run-id';
    const validation = validateDeploymentLifecycle({ plan, run, result });
    expect(validation.valid).toBe(false);
    expect(validation.issues.some((i) => i.code === 'RESULT_RUN_MISMATCH')).toBe(true);
  });
});
