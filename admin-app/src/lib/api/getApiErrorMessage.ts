import type { ApiErrorPayload } from '@/types/auth';

const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export const formatApiToastMessage = (message: string) =>
  message
    .replace(/[—–]/g, ' - ')
    .replace(/→/g, ' to ')
    .replace(/✓/g, 'Done:')
    .replace(/✗/g, 'Failed:')
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    .trim();

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object';

const hasApiErrorMessage = (value: unknown): value is ApiErrorPayload => {
  if (!isObject(value) || !('error' in value)) {
    return false;
  }

  const error = value.error;
  return (
    isObject(error) && 'message' in error && typeof error.message === 'string'
  );
};

export const getApiErrorMessage = (error: unknown) => {
  if (!isObject(error)) {
    return DEFAULT_ERROR_MESSAGE;
  }

  if ('data' in error && hasApiErrorMessage(error.data)) {
    return formatApiToastMessage(error.data.error.message);
  }

  if ('message' in error && typeof error.message === 'string') {
    return formatApiToastMessage(error.message);
  }

  return DEFAULT_ERROR_MESSAGE;
};

// `error.code` is the stable field for branching UI behavior (rate limits,
// wrong-portal, etc) — backend messages are for display text only and can
// change wording without notice.
export const getApiErrorCode = (error: unknown): string | undefined => {
  if (
    !isObject(error) ||
    !('data' in error) ||
    !hasApiErrorMessage(error.data)
  ) {
    return undefined;
  }
  return error.data.error.code;
};
