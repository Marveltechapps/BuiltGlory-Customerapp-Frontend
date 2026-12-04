import { ApiError } from '../api';

/** Prefer API validation detail, then error.message. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const detail = error.details?.[0]?.message;
    if (detail) return detail;
    return error.message || 'Something went wrong';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}

export function isAbort(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'CanceledError');
}

export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.details) return {};
  const out: Record<string, string> = {};
  for (const detail of error.details) {
    if (detail.field) out[detail.field] = detail.message;
  }
  return out;
}
