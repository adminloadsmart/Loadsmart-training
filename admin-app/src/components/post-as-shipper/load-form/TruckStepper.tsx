import * as React from 'react';

import { Chip } from '@/components/post-as-shipper/load-form/Chip';
import {
  TRUCK_BODY_CARDS,
  TRUCK_BODY_LABELS,
  TRUCK_STEP_PROMPTS,
  TRUCK_STEPS,
} from '@/data/post-load-form-content';
import { PostShipperContext } from '@/hooks/usePostLoadLookups';
import {
  useGetBrokerTruckOptionsQuery,
  useGetPostingTruckOptionsQuery,
} from '@/store/api/loadsmartOpsApi';
import { cn } from '@/lib/utils';
import type {
  TruckStepKey,
  TruckStepperProps,
} from '@/types/components/post-load-form';

const STEP_KEYS = TRUCK_STEPS.map((step) => step.key);

type StepOption = { label: string; value: string };

/** Body → tonnes → length; each step narrows the next. */
export function TruckStepper({
  line,
  onChange,
  optionsSource = 'posting',
}: TruckStepperProps) {
  const tenantId = React.useContext(PostShipperContext);
  const firstEmpty = STEP_KEYS.findIndex((key) => !line[key]);
  const [activeIndex, setActiveIndex] = React.useState(Math.max(firstEmpty, 0));
  const activeKey: TruckStepKey = STEP_KEYS[activeIndex];

  // The backend narrows each step by the earlier picks.
  const filters = {
    ...(line.body ? { body: line.body } : {}),
    ...(line.body && line.capacityTons
      ? { capacityTons: Number(line.capacityTons) }
      : {}),
  };
  const posting = useGetPostingTruckOptionsQuery(
    { tenantId: tenantId ?? '', ...filters },
    { skip: optionsSource !== 'posting' || tenantId === null }
  );
  const broker = useGetBrokerTruckOptionsQuery(filters, {
    skip: optionsSource !== 'broker',
  });
  const { data: options, isFetching } =
    optionsSource === 'broker' ? broker : posting;

  const optionsFor = (key: TruckStepKey): StepOption[] => {
    if (!options) return [];
    if (key === 'capacityTons') {
      return options.capacities.map((tons) => ({
        label: String(tons),
        value: String(tons),
      }));
    }
    if (key === 'lengthFt') {
      return options.lengthsFt.map((length) => ({
        label: length,
        value: length,
      }));
    }
    return [];
  };

  // Picking a value clears the steps after it, then moves on to the next one.
  const pick = (key: TruckStepKey, option: StepOption) => {
    const index = STEP_KEYS.indexOf(key);
    const cleared = Object.fromEntries(
      STEP_KEYS.slice(index + 1).map((later) => [later, ''])
    );
    onChange({
      [key]: option.label,
      ...(key === 'capacityTons' || key === 'lengthFt'
        ? { [key]: option.value }
        : {}),
      ...cleared,
    });
    setActiveIndex(Math.min(index + 1, STEP_KEYS.length - 1));
  };

  const prompt = TRUCK_STEP_PROMPTS[activeKey];

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        {TRUCK_STEPS.map((step, index) => {
          const unlocked = index === 0 || Boolean(line[STEP_KEYS[index - 1]]);
          const active = index === activeIndex;
          const value = line[step.key];
          return (
            <button
              key={step.key}
              type="button"
              disabled={!unlocked}
              onClick={() => setActiveIndex(index)}
              className={cn(
                'flex items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed',
                active
                  ? 'border-[#2B5CE6] bg-white ring-1 ring-[#2B5CE6]/30'
                  : 'border-transparent bg-muted/50'
              )}
            >
              <span
                className={cn(
                  'flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                  active
                    ? 'bg-[#2B5CE6] text-white'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {index + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] text-muted-foreground">
                  {step.label}
                </span>
                <span className="block truncate text-[13px] font-semibold">
                  {(step.key === 'body' && line.body
                    ? TRUCK_BODY_LABELS[line.body]
                    : value) || 'Not set'}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-[10px] border border-border p-4">
        <div className="text-[14px] font-semibold">{prompt.title}</div>
        <p className="mt-1.5 text-[12.5px] text-muted-foreground">
          {prompt.description}
        </p>
        {activeKey === 'body' ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {TRUCK_BODY_CARDS.map((card) => (
              <button
                key={card.value}
                type="button"
                aria-pressed={line.body === card.value}
                onClick={() => {
                  pick('body', {
                    label: card.value,
                    value: card.value,
                  });
                }}
                className={cn(
                  'min-w-0 rounded-[10px] border px-3 py-2 text-left transition-colors',
                  line.body === card.value
                    ? 'border-[#2B5CE6] bg-[#EEF3FE]'
                    : 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]'
                )}
              >
                <span className="block truncate text-[13px] font-semibold">
                  {card.label}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                  {card.description}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {isFetching && !options ? (
              <span className="text-[12.5px] text-muted-foreground">
                Loading options…
              </span>
            ) : null}
            {optionsFor(activeKey).map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={line[activeKey] === option.label}
                onClick={() => pick(activeKey, option)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
