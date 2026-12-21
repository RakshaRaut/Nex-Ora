import { describe, expect, it } from 'vitest';
import { normalizeApiError } from '@/lib/api';

describe('normalizeApiError', () => {
  it('preserves API errors that were already normalized by the response interceptor', () => {
    const error = {
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'A required field is missing.',
    };

    expect(normalizeApiError(error)).toEqual(error);
  });
});
