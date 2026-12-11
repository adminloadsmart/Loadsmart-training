'use client';

import { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  SlidersHorizontal,
} from 'lucide-react';

import { FILTER_PANEL_LABELS } from '@/data/common/admin-ui';
import { countActiveFilters, countSelectedValues } from '@/lib/filters';
import { cn } from '@/lib/utils';
import type {
  CommonFilterField,
  CommonFilterPanelProps,
} from '@/types/components/admin';

// Data-driven side filter panel, ported from the shipper app's My Drivers /
// My Fleet panel and restyled with the admin console's tokens.
export function CommonFilterPanel({
  sections,
  values,
  onChange,
  collapsed,
  onCollapsedChange,
  labels: labelOverrides,
  deferred = false,
  expandOnHover = false,
  hideHeader = false,
  className,
}: CommonFilterPanelProps) {
  const labels = { ...FILTER_PANEL_LABELS, ...labelOverrides };
  const activeCount = countActiveFilters(values);
  // `collapsed` is the pinned state; hovering only opens it while unpinned.
  const [isHovered, setIsHovered] = useState(false);
  // Set when the arrow unpins the panel: the pointer is still over it, so
  // hovering mustn't reopen it until the pointer has left once.
  const ignoreHoverRef = useRef(false);
  const isOpenOnHover = expandOnHover && collapsed && isHovered;
  const isCollapsed = collapsed && !isOpenOnHover;

  // Deferred mode edits a draft that re-syncs whenever the applied values
  // change from outside (e.g. a chip removed under the search bar).
  const [draft, setDraft] = useState(values);
  const [appliedValues, setAppliedValues] = useState(values);
  if (appliedValues !== values) {
    setAppliedValues(values);
    setDraft(values);
  }
  const shown = deferred ? draft : values;
  const draftCount = countSelectedValues(draft);

  const setField = (fieldId: string, next: readonly string[]) => {
    if (deferred) setDraft({ ...draft, [fieldId]: next });
    else onChange({ ...values, [fieldId]: next });
  };

  const clearAll = () => {
    setDraft({});
    onChange({});
  };

  return (
    <aside
      aria-label={labels.title}
      onMouseOver={
        expandOnHover
          ? (event) => {
              if (ignoreHoverRef.current) return;
              if (
                !(event.target as HTMLElement).closest(
                  '[data-filter-hover-zone]'
                )
              )
                return;
              setIsHovered(true);
            }
          : undefined
      }
      onMouseLeave={
        expandOnHover
          ? () => {
              ignoreHoverRef.current = false;
              setIsHovered(false);
            }
          : undefined
      }
      className={cn(
        'sticky top-0 flex shrink-0 flex-col self-start overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-[width] duration-300 ease-out',
        isCollapsed ? 'w-[88px]' : 'w-[240px]',
        className
      )}
    >
      {isCollapsed ? (
        <div className="flex flex-col items-center">
          <div
            data-filter-hover-zone=""
            className="flex w-full flex-col items-center gap-1.5 border-b border-border px-2 py-4"
          >
            <span className="relative flex size-6 items-center justify-center text-foreground">
              <SlidersHorizontal aria-hidden="true" className="size-[18px]" />
              {activeCount > 0 ? (
                <span className="absolute -right-2.5 -top-2 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold leading-none text-primary-foreground">
                  {activeCount}
                </span>
              ) : null}
            </span>
            <span className="text-[13px] font-semibold text-foreground">
              {labels.title}
            </span>
          </div>
          <button
            type="button"
            aria-label={labels.expand}
            aria-expanded={false}
            onClick={() => onCollapsedChange(false)}
            className="mt-4 flex size-8 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted"
          >
            <ChevronsRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      ) : (
        <>
          {!hideHeader ? (
            <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-border px-5">
              <span className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
                <SlidersHorizontal aria-hidden="true" className="size-4" />
                {labels.title}
              </span>
              <button
                type="button"
                aria-label={isOpenOnHover ? labels.pin : labels.collapse}
                aria-expanded
                aria-pressed={expandOnHover ? !collapsed : undefined}
                title={
                  expandOnHover
                    ? isOpenOnHover
                      ? labels.pin
                      : labels.collapse
                    : undefined
                }
                onClick={() => {
                  if (!collapsed) {
                    ignoreHoverRef.current = true;
                    setIsHovered(false);
                  }
                  onCollapsedChange(!collapsed);
                }}
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {isOpenOnHover ? (
                  <ChevronsRight aria-hidden="true" className="size-4" />
                ) : (
                  <ChevronsLeft aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            {sections.map((section) => {
              // List fields show their choice by highlighting the row, so
              // they add no badge. Fields may share an id (one value set
              // split into groups) — count each id once.
              const selectedCount = [
                ...new Set(
                  section.fields
                    .filter((field) => field.type !== 'list')
                    .map((field) => field.id)
                ),
              ].reduce((total, id) => total + (shown[id]?.length ?? 0), 0);
              const fields = section.fields.map((field) =>
                field.type === 'list' ? (
                  <ListField
                    key={`${field.id}:${field.label}`}
                    field={field}
                    selected={shown[field.id] ?? []}
                    onChange={(next) => setField(field.id, next)}
                  />
                ) : (
                  <CheckboxField
                    key={`${field.id}:${field.label}`}
                    field={field}
                    selected={shown[field.id] ?? []}
                    onChange={(next) => setField(field.id, next)}
                    showMore={labels.showMore}
                    showLess={labels.showLess}
                  />
                )
              );
              if (!section.title) {
                return (
                  <div
                    key={section.id}
                    className="flex flex-col gap-4 px-4 py-3"
                  >
                    {fields}
                  </div>
                );
              }
              return (
                <details
                  key={section.id}
                  open={section.defaultOpen ?? true}
                  className="group/section border-t border-border first:border-t-0"
                >
                  <summary className="flex h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center gap-2">
                      <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-foreground">
                        {section.title}
                      </span>
                      {selectedCount > 0 ? (
                        <span className="rounded bg-blue-50 px-1.5 text-[10.5px] font-bold leading-4 text-primary">
                          {selectedCount}
                        </span>
                      ) : null}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className="size-3.5 text-muted-foreground transition-transform group-open/section:rotate-180"
                    />
                  </summary>
                  <div className="flex flex-col gap-4 px-3 pb-4 pt-0.5">
                    {fields}
                  </div>
                </details>
              );
            })}
          </div>

          {deferred ? (
            <div className="flex shrink-0 items-center gap-3 border-t border-border bg-card px-4 py-3">
              <button
                type="button"
                onClick={clearAll}
                disabled={draftCount === 0 && activeCount === 0}
                className="flex h-8 grow items-center justify-center text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                {labels.clearAll}
              </button>
              <button
                type="button"
                onClick={() => onChange(draft)}
                className="flex h-8 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                {labels.apply}
                {draftCount > 0 ? (
                  <span className="flex h-[15px] items-center justify-center rounded-full bg-white/20 px-1.5 text-[10px] font-semibold leading-none">
                    {draftCount}
                  </span>
                ) : null}
              </button>
            </div>
          ) : null}
        </>
      )}
    </aside>
  );
}

const FIELD_LABEL_CLASSES =
  'block px-1.5 pb-1.5 text-[11.5px] font-semibold text-muted-foreground';

type FieldProps<T extends CommonFilterField['type']> = {
  field: Extract<CommonFilterField, { type: T }>;
  selected: readonly string[];
  onChange: (next: readonly string[]) => void;
};

function CheckboxField({
  field,
  selected,
  onChange,
  showMore,
  showLess,
}: FieldProps<'checkbox'> & {
  showMore: (hidden: number) => string;
  showLess: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const limit = field.visibleCount;
  const hiddenCount = limit ? Math.max(0, field.options.length - limit) : 0;
  // Collapsed, the list keeps its first `limit` options plus anything ticked.
  const options =
    limit && hiddenCount > 0 && !expanded
      ? field.options.filter(
          (option, index) => index < limit || selected.includes(option.value)
        )
      : field.options;

  const toggle = (value: string) =>
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );

  return (
    <fieldset className="flex min-w-0 flex-col">
      {field.label ? (
        <legend className={FIELD_LABEL_CLASSES}>{field.label}</legend>
      ) : null}
      {options.map((option) => {
        const checked = selected.includes(option.value);
        return (
          <label
            key={option.value}
            className={cn(
              'relative flex h-8 items-center gap-2 rounded-md px-1.5 transition-colors hover:bg-muted',
              option.disabled
                ? 'cursor-not-allowed opacity-60'
                : 'cursor-pointer'
            )}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={option.disabled}
              onChange={() => toggle(option.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                'flex size-4 shrink-0 items-center justify-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
                checked
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-background'
              )}
            >
              {checked ? <Check className="size-3" strokeWidth={3} /> : null}
            </span>
            <span
              title={option.label}
              className={cn(
                'min-w-0 flex-1 truncate text-[12.5px]',
                checked ? 'font-semibold text-foreground' : 'text-foreground'
              )}
            >
              {option.label}
            </span>
            {option.count !== undefined ? (
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {option.count}
              </span>
            ) : null}
          </label>
        );
      })}
      {hiddenCount > 0 ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className="mt-1 flex w-fit items-center gap-1 px-1.5 text-[11.5px] font-semibold text-primary hover:underline"
        >
          {expanded ? showLess : showMore(hiddenCount)}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-3 transition-transform',
              expanded && 'rotate-180'
            )}
          />
        </button>
      ) : null}
    </fieldset>
  );
}

function ListField({ field, selected, onChange }: FieldProps<'list'>) {
  return (
    <div
      role="radiogroup"
      aria-label={field.label || undefined}
      className="flex min-w-0 flex-col"
    >
      {field.options.map((option) => {
        const checked = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={option.disabled}
            onClick={() => onChange([option.value])}
            className={cn(
              'flex h-8 items-center gap-2 rounded-md px-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              checked ? 'bg-blue-50' : 'hover:bg-muted'
            )}
          >
            <span
              title={option.label}
              className={cn(
                'min-w-0 flex-1 truncate text-[12.5px]',
                checked ? 'font-semibold text-primary' : 'text-foreground'
              )}
            >
              {option.label}
            </span>
            {option.count !== undefined ? (
              <span
                className={cn(
                  'text-[11px] tabular-nums',
                  checked
                    ? 'font-semibold text-primary'
                    : 'text-muted-foreground'
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
