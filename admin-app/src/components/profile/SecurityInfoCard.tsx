import { formatDate } from './shared';

export function SecurityInfoCard({ updatedAt }: { updatedAt: string }) {
  return (
    <div className="w-full rounded-xl border border-[#E2E8F0] bg-white p-6">
      <h2 className="text-[16px] leading-6 font-semibold text-[#0F172A]">
        Security info
      </h2>
      <div className="mt-1 flex items-center justify-between py-3">
        <span className="text-[14px] leading-5 font-normal text-[#64748B]">
          Last updated
        </span>
        <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
          {formatDate(updatedAt)}
        </span>
      </div>
      <div className="flex items-center justify-between border-t border-[#F1F5F9] py-3">
        <span className="text-[14px] leading-5 font-normal text-[#64748B]">
          Active session
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-[#E9F7F3] px-2 py-1 text-[12px] leading-4 font-medium text-[#179672]">
          Current browser
        </span>
      </div>
      <p className="mt-2 text-[12px] leading-5 font-normal text-[#64748B]">
        Updating your password will keep your current session active while
        signing out other devices for account security.
      </p>
    </div>
  );
}
