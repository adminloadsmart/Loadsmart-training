import { REFRESH_TOKEN_COOKIE_NAME } from '@/lib/api/authCookieNames';
const REFRESH_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const isBrowser = () => typeof document !== 'undefined';

export const setRefreshTokenCookie = (refreshToken: string) => {
  if (!isBrowser()) {
    return;
  }

  const secure = window.location.protocol === 'https:' ? '; Secure' : '';

  document.cookie = `${REFRESH_TOKEN_COOKIE_NAME}=${encodeURIComponent(
    refreshToken
  )}; Path=/; Max-Age=${REFRESH_TOKEN_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
};

export const getRefreshTokenCookie = () => {
  if (!isBrowser()) {
    return null;
  }
  if (process.env.NEXT_PUBLIC_TRAINING === '1') return 'training';

  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith(`${REFRESH_TOKEN_COOKIE_NAME}=`));

  if (!cookie) {
    return null;
  }

  return decodeURIComponent(cookie.split('=').slice(1).join('='));
};

export const clearRefreshTokenCookie = () => {
  if (!isBrowser()) {
    return;
  }

  document.cookie = `${REFRESH_TOKEN_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
};
