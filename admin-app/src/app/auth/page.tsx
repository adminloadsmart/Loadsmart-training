import { GuestGuard } from '@/components/auth/guards/GuestGuard';
import LoginScreen from '@/components/auth/LoginScreen';

export default function HomePage() {
  return (
    <GuestGuard>
      <LoginScreen />
    </GuestGuard>
  );
}
