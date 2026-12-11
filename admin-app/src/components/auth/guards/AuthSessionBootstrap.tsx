'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

import {
  clearRefreshTokenCookie,
  getRefreshTokenCookie,
  setRefreshTokenCookie,
} from '@/lib/api/refreshTokenCookie';
import { stripRefreshToken } from '@/lib/auth/session';
import { useRefreshSessionMutation } from '@/store/api/authApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearSession,
  finishBootstrapping,
  setSession,
} from '@/store/slices/authSlice';
import type { AuthSessionBootstrapProps } from '@/types/components/guards';

export function AuthSessionBootstrap({ children }: AuthSessionBootstrapProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [refreshSession] = useRefreshSessionMutation();
  const hasBootstrappedRef = useRef(false);

  useEffect(() => {
    if (hasBootstrappedRef.current || isAuthenticated) {
      return;
    }

    const refreshToken = getRefreshTokenCookie();

    if (!refreshToken) {
      hasBootstrappedRef.current = true;
      dispatch(finishBootstrapping());
      return;
    }

    hasBootstrappedRef.current = true;

    refreshSession()
      .unwrap()
      .then((response) => {
        setRefreshTokenCookie(response.data.refreshToken);
        dispatch(setSession(stripRefreshToken(response.data)));
      })
      .catch(() => {
        clearRefreshTokenCookie();
        dispatch(clearSession());
        router.replace('/auth');
      });
  }, [dispatch, isAuthenticated, refreshSession, router]);

  return children;
}
