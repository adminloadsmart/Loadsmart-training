import { CONSOLE_ROLE } from '@/data/common/nav-links';
import { cn } from '@/lib/utils';

export function DeskProfileCard({ collapsed }: { collapsed?: boolean }) {
  return (
    <div
      aria-hidden={collapsed}
      className={cn(
        'mx-3 overflow-hidden rounded-[13px] border border-[#334D79] bg-[#1D3562] px-3.5 py-3 transition-all duration-300 ease-out',
        collapsed
          ? 'mb-0 max-h-0 -translate-y-2 pt-0 pb-0 opacity-0'
          : 'mb-1 max-h-32 translate-y-0 pt-[15px] pb-[13px] opacity-100'
      )}
    >
      <p className="text-[15px] leading-5 font-bold text-white">
        {CONSOLE_ROLE.name}
      </p>

      <div className="mt-[10px] flex items-start gap-[7px]">
        <span className="mt-[1px] flex size-[13px] shrink-0 items-center justify-center rounded-full border-2 border-[#86EFAC]">
          <span className="size-[5px] rounded-full bg-[#4ADE80]" />
        </span>

        <p className="max-w-[175px] text-[15px] leading-4 font-bold tracking-[0.08em] text-[#9CAFD0] uppercase">
          {CONSOLE_ROLE.role}
        </p>
      </div>
    </div>
  );
}
