import { cn } from '@/lib/utils';

/** A truck number styled like an Indian number plate. */
export function TrackingPlate({
  number,
  small = false,
  className,
}: {
  number: string;
  small?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        // The design's .plate: mono 12px bold on #FEF3C7 with a #FCD34D border.
        "inline-block self-center whitespace-nowrap rounded-[6px] border border-[#FCD34D] bg-[#FEF3C7] font-[ui-monospace,'SF_Mono',Menlo,Consolas,monospace] font-bold leading-[1.5] tracking-[0.04em] text-[#713F12]",
        small ? 'px-1.5 py-0 text-[11px]' : 'px-[7px] py-px text-[12px]',
        className
      )}
    >
      {number}
    </span>
  );
}
