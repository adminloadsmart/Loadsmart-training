export const getAuthRedirectPath = () => {
  if (typeof window === 'undefined') {
    return '/';
  }

  const redirectTo = new URLSearchParams(window.location.search).get(
    'redirectTo'
  );

  if (
    !redirectTo ||
    !redirectTo.startsWith('/') ||
    redirectTo.startsWith('//')
  ) {
    return '/';
  }

  return redirectTo;
};
