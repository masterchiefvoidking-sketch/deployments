import type { ValidationIssue, ValidationResult } from './types.js';

/** Generate a unique identifier with an optional prefix. */
export function generateId(prefix: string): string {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return `${prefix}-${suffix}`;
}

/** Return the current ISO timestamp. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** Create a validation result from a list of issues. */
export function validationResult(issues: ValidationIssue[]): ValidationResult {
  return { valid: issues.length === 0, issues };
}

/** Check that a string value is non-empty after trimming. */
export function requireNonEmpty(
  value: string | undefined,
  field: string,
  code: string,
): ValidationIssue | null {
  if (!value || value.trim().length === 0) {
    return { code, message: `${field} is required`, field };
  }
  return null;
}

/** Check that an object reference is present. */
export function requirePresent<T>(
  value: T | undefined | null,
  field: string,
  code: string,
): ValidationIssue | null {
  if (value === undefined || value === null) {
    return { code, message: `${field} is required`, field };
  }
  return null;
}
