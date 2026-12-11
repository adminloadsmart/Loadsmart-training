import type { LoadFunnelProps } from '@/types/components/analytics';

export function LoadFunnel({ stages }: LoadFunnelProps) {
  const max = Math.max(...stages.map((stage) => stage.count), 1);

  return (
    <ul className="flex flex-col gap-3.5 px-6 pb-6 pt-2">
      {stages.map((stage) => (
        <li
          key={stage.id}
          className="grid grid-cols-[minmax(120px,190px)_1fr_40px] items-center gap-4 text-[13px]"
        >
          <span className="text-foreground">{stage.label}</span>
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="presentation"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(stage.count / max) * 100}%` }}
            />
          </div>
          <span className="text-right font-semibold tabular-nums text-foreground">
            {stage.count}
          </span>
        </li>
      ))}
    </ul>
  );
}
