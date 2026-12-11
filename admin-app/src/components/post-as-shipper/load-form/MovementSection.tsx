import { Lock, Package, Truck, Users } from 'lucide-react';

import { Pip } from '@/components/admin/ui/Pip';
import { StageSection } from '@/components/post-as-shipper/load-form/StageSection';
import {
  MODE_CARDS,
  MODE_TARGETS,
  POST_LOAD_COPY,
} from '@/data/post-load-form-content';
import { isStageDone } from '@/lib/post-load-form';
import { cn } from '@/lib/utils';
import type {
  MovementSectionProps,
  PostMode,
} from '@/types/components/post-load-form';

const MODE_ICONS: Record<PostMode, typeof Users> = {
  market_fleet: Users,
  indent: Package,
  own_fleet: Truck,
};

export function MovementSection({
  form,
  missing,
  onChange,
}: MovementSectionProps) {
  const target = MODE_TARGETS[form.mode];
  return (
    <StageSection
      stage={3}
      label={POST_LOAD_COPY.movementSection}
      description={POST_LOAD_COPY.movementDescription}
      required
      done={isStageDone(missing, 'movement')}
    >
      <div
        role="radiogroup"
        aria-label={POST_LOAD_COPY.movementSection}
        className="grid overflow-hidden rounded-[10px] border border-border sm:grid-cols-3"
      >
        {MODE_CARDS.map((mode) => {
          const Icon = MODE_ICONS[mode.id];
          const selected = mode.id === form.mode;
          return (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!mode.enabled}
              onClick={() => onChange({ mode: mode.id })}
              className={cn(
                'flex flex-col items-start gap-2 border-border p-4 text-left transition-colors sm:border-l sm:first:border-l-0',
                selected ? 'bg-[#EEF3FE]' : 'bg-card hover:bg-muted/40'
              )}
            >
              <div
                className={cn(
                  'flex items-center gap-2 text-[14px] font-semibold',
                  selected ? 'text-[#1E46B8]' : 'text-foreground'
                )}
              >
                <Icon className="size-4" />
                {mode.label}
              </div>
              <p className="text-[12.5px] leading-5 text-muted-foreground">
                {mode.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-[10px] border border-border">
        <div className="flex items-center justify-between px-4 py-3.5">
          <span className="text-[14px] font-semibold">
            {POST_LOAD_COPY.whoGetsIt}
          </span>
          <span className="text-[12px] text-muted-foreground">
            {target.summary}
          </span>
        </div>
        <div className="flex items-center gap-3 border-t border-border px-4 py-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-[#0B1B3F] text-[12px] font-bold text-white">
            L
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-semibold">{target.name}</div>
            <div className="text-[11.5px] text-muted-foreground">
              {target.note}
            </div>
          </div>
          <Pip
            label={target.badge}
            tone="green"
            dot={false}
            className="px-3 py-1.5 text-[11.5px]"
          />
          <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <p className="border-t border-border bg-muted/30 px-4 py-3 text-[12.5px] text-muted-foreground">
          {target.footer}
        </p>
      </div>
    </StageSection>
  );
}
