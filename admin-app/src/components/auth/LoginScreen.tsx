import AuthImagePanel from '@/components/auth/AuthImagePanel';

import AuthPanel from '@/components/auth/AuthPanel';

export default function LoginScreen() {
  return (
    <div className="grid h-screen w-full grid-cols-1 md:grid-cols-2">
      <AuthImagePanel />
      <AuthPanel />
    </div>
  );
}
