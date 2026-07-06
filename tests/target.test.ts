import { describe, expect, it } from 'vitest';
import { createDeploymentTarget, validateDeploymentTarget } from '../src/target.js';

describe('createDeploymentTarget', () => {
  it('creates a target with generated id and default configuration', () => {
    const target = createDeploymentTarget({
      environment: { id: 'env-1', name: 'staging', environmentRef: 'env://staging' },
      provider: 'vercel',
    });
    expect(target.id).toMatch(/^target-/);
    expect(target.provider).toBe('vercel');
    expect(target.configuration).toEqual({});
    expect(target.createdAt).toBeTruthy();
  });
});

describe('validateDeploymentTarget', () => {
  it('accepts a valid target', () => {
    const target = createDeploymentTarget({
      environment: { id: 'env-1', name: 'staging', environmentRef: 'env://staging' },
      provider: 'docker',
      configuration: { image: 'app:latest' },
    });
    const result = validateDeploymentTarget(target);
    expect(result.valid).toBe(true);
  });

  it('rejects invalid provider type', () => {
    const target = createDeploymentTarget({
      environment: { id: 'env-1', name: 'staging', environmentRef: 'env://staging' },
      provider: 'vercel',
    });
    target.provider = 'unknown-provider' as typeof target.provider;
    const result = validateDeploymentTarget(target);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.code === 'INVALID_PROVIDER')).toBe(true);
  });
});
