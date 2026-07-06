import { describe, expect, it } from 'vitest';
import { createStubProvider, KNOWN_PROVIDER_TYPES, validateProviderAdapter } from '../src/provider.js';
import { createDeploymentTarget } from '../src/target.js';

describe('KNOWN_PROVIDER_TYPES', () => {
  it('includes all documented provider kinds', () => {
    expect(KNOWN_PROVIDER_TYPES).toContain('vercel');
    expect(KNOWN_PROVIDER_TYPES).toContain('netlify');
    expect(KNOWN_PROVIDER_TYPES).toContain('github-pages');
    expect(KNOWN_PROVIDER_TYPES).toContain('docker');
    expect(KNOWN_PROVIDER_TYPES).toContain('local-server');
    expect(KNOWN_PROVIDER_TYPES).toContain('static-export');
    expect(KNOWN_PROVIDER_TYPES).toContain('cloud-vm');
    expect(KNOWN_PROVIDER_TYPES).toContain('custom');
  });
});

describe('createStubProvider', () => {
  it('creates a stub that does not perform real deployments', async () => {
    const provider = createStubProvider('vercel', 'Vercel Stub');
    const target = createDeploymentTarget({
      environment: { id: 'e1', name: 'prod', environmentRef: 'env://prod' },
      provider: 'vercel',
    });

    expect(validateProviderAdapter(provider).valid).toBe(true);

    const deployResult = await provider.deploy(
      { id: 'run-1', planId: 'plan-1', targetId: target.id, status: 'running' },
      {
        id: 'plan-1',
        createdAt: '2026-07-01T00:00:00.000Z',
        artifact: { id: 'a1', uri: 'pkg://app/1.0.0' },
        target: target.environment,
        rollback: { strategy: { type: 'snapshot', snapshotId: 's1' } },
        verification: { id: 'v1', source: 'testing', summary: 'ok', passedAt: '2026-07-01T00:00:00.000Z' },
        risk: 'low',
      },
    );
    expect(deployResult.success).toBe(false);
    expect(deployResult.failureDetails?.code).toBe('PROVIDER_NOT_INTEGRATED');
  });
});

describe('validateProviderAdapter', () => {
  it('rejects provider without required fields', () => {
    const result = validateProviderAdapter({
      type: 'custom',
      name: '',
      validateTarget: () => ({ valid: true, issues: [] }),
    });
    expect(result.valid).toBe(false);
  });
});
