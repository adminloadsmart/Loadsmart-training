'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { clearRefreshTokenCookie } from '@/lib/api/refreshTokenCookie';
import { useLogoutMutation } from '@/store/api/authApi';
import { useAppDispatch } from '@/store/hooks';
import { clearSession } from '@/store/slices/authSlice';

export const useAuthActions = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation();

  const logout = useCallback(async () => {
    try {
      await logoutMutation().unwrap();
      toast.success('Logged out', {
        description: 'Your session has been cleared on this device.',
      });
    } catch (error) {
      toast.error('Could not log out cleanly', {
        description: getApiErrorMessage(error),
      });
    } finally {
      clearRefreshTokenCookie();
      dispatch(clearSession());
      router.push('/auth');
    }
  }, [dispatch, logoutMutation, router]);

  return {
    logout,
    isLoggingOut,
  };
};
