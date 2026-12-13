// Tiny dependency-free validation helpers. They never throw: problems are
// collected as issues with a path such as "provinces[3].ownerId1747".

export type Severity = 'error' | 'warning';

export interface ValidationIssue {
  readonly severity: Severity;
  readonly path: string;
  readonly message: string;
}

export type Guard<T> = (v: unknown) => v is T;

export const ID_PATTERN = /^[a-z][a-z0-9_]*$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function report(issues: ValidationIssue[], severity: Severity, path: string, message: string): void {
  issues.push({ severity, path, message });
}

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export const isString: Guard<string> = (v): v is string => typeof v === 'string';
export const isNonEmptyString: Guard<string> = (v): v is string => typeof v === 'string' && v.trim() !== '';
export const isId: Guard<string> = (v): v is string => typeof v === 'string' && ID_PATTERN.test(v);
export const isHexColor: Guard<string> = (v): v is string => typeof v === 'string' && HEX_COLOR_PATTERN.test(v);

export function isOneOf<T extends string>(values: readonly T[]): Guard<T> {
  return (v): v is T => typeof v === 'string' && (values as readonly string[]).includes(v);
}

export function isArrayOf<T>(guard: Guard<T>): Guard<readonly T[]> {
  return (v): v is readonly T[] => Array.isArray(v) && v.every(guard);
}

export function orNull<T>(guard: Guard<T>): Guard<T | null> {
  return (v): v is T | null => v === null || guard(v);
}

/** Required field: missing or malformed → error, returns undefined. */
export function req<T>(
  obj: Record<string, unknown>, key: string, path: string, issues: ValidationIssue[],
  guard: Guard<T>, expected: string,
): T | undefined {
  const v = obj[key];
  if (v === undefined) {
    report(issues, 'error', `${path}.${key}`, 'missing required field');
    return undefined;
  }
  if (!guard(v)) {
    report(issues, 'error', `${path}.${key}`, `expected ${expected}, got ${JSON.stringify(v)}`);
    return undefined;
  }
  return v;
}

/** Optional field: absent → undefined silently; malformed → error. */
export function opt<T>(
  obj: Record<string, unknown>, key: string, path: string, issues: ValidationIssue[],
  guard: Guard<T>, expected: string,
): T | undefined {
  return obj[key] === undefined ? undefined : req(obj, key, path, issues, guard, expected);
}

/** Unknown keys are usually typos in data files → warning. */
export function warnUnknownKeys(
  obj: Record<string, unknown>, allowed: readonly string[], path: string, issues: ValidationIssue[],
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) report(issues, 'warning', `${path}.${key}`, 'unknown field');
  }
}
