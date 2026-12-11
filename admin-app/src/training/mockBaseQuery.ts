// Training build only: answers the console's API calls in the browser instead of the backend.
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';

import { handle } from '@/training/routes';

export const TRAINING = process.env.NEXT_PUBLIC_TRAINING === '1';

export const mockBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args) => {
  const a = typeof args === 'string' ? { url: args } : args;
  const u = new URL(a.url, 'https://api.training');
  const params = (a as FetchArgs).params as Record<string, unknown> | undefined;
  if (params)
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) v.forEach((x) => u.searchParams.append(k, String(x)));
      else u.searchParams.set(k, String(v));
    }
  const path = u.pathname.replace(/^\/+/, '');
  const method = (a.method || 'GET').toUpperCase();
  try {
    const out = await handle(method, path, u.searchParams, a.body);
    if (out === undefined) {
      console.warn('[training] no handler', method, path + u.search);
      return { error: { status: 404, data: { error: { code: 'not_in_training', message: 'Not available in the training build' } } } };
    }
    return { data: { data: out } };
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    return { error: { status: 400, data: { error: { code: 'training', message: m } } } };
  }
};
