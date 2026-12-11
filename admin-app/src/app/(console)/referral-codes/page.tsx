import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ReferralCodesScreen } from '@/components/referral-codes/ReferralCodesScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function ReferralCodesPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.referralCodes}>
      <ReferralCodesScreen />
    </RoleGuard>
  );
}
