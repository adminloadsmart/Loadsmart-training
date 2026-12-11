'use client';

import * as React from 'react';
import { Upload, X } from 'lucide-react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/admin/ui/Sheet';
import { cn } from '@/lib/utils';
import {
  BUTTON,
  CONSOLE_ROOT_CLASSES,
  DRAWER,
  FIELD,
  FILE_BOX,
  LAYOUT,
  RADIO_CARDS_CLASSES,
  TEXT,
} from '@/data/console-ui';

/** The Tracking console's drawer and form controls, as in "Tracking · Loadsmart Admin". */
export function TrackingDrawer({
  open,
  onClose,
  title,
  subtitle,
  footer,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        className={cn(
          CONSOLE_ROOT_CLASSES,
          'w-full gap-0 overflow-hidden border-0 p-0 [&>button:last-child]:hidden',
          wide ? 'sm:max-w-[780px]' : 'sm:max-w-[520px]'
        )}
      >
        <div className={DRAWER.base}>
          <div className={DRAWER.head}>
            <div>
              <SheetTitle asChild>
                <h2>{title}</h2>
              </SheetTitle>
              {subtitle ? (
                <SheetDescription asChild>
                  <p>{subtitle}</p>
                </SheetDescription>
              ) : (
                <SheetDescription className={'sr-only'}>
                  {title}
                </SheetDescription>
              )}
            </div>
            <div className={LAYOUT.spacer} />
            <button
              type="button"
              className={BUTTON.icon}
              aria-label="Close"
              onClick={onClose}
            >
              <X />
            </button>
          </div>
          <div className={DRAWER.body}>{children}</div>
          <div className={DRAWER.foot}>{footer}</div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** A labelled field with an optional red star, hint and error. */
export function TrackingField({
  id,
  label,
  required = false,
  hint,
  error,
  className,
  children,
}: {
  id?: string;
  label: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(FIELD.base, error && FIELD.invalid, className)}>
      <label data-slot="label" htmlFor={id}>
        {label}
        {required ? (
          <span className={FIELD.requiredStar} aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? <div className={FIELD.hint}>{hint}</div> : null}
      {error ? <div className={FIELD.error}>{error}</div> : null}
    </div>
  );
}

/** Radio cards: one choice, each a bordered card that turns blue when picked. */
export function TrackingRadioCards<T extends string>({
  name,
  options,
  value,
  onChange,
  label,
}: {
  name: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | '';
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={RADIO_CARDS_CLASSES}>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

/** A dashed "Attach a file" box. */
export function TrackingFileBox({
  id,
  file,
  accept,
  onFile,
  hint = 'PDF, JPG or PNG',
  invalid = false,
}: {
  id: string;
  file: File | null;
  accept: string;
  onFile: (file: File | null) => void;
  hint?: string;
  invalid?: boolean;
}) {
  return (
    <label
      data-slot="file"
      htmlFor={id}
      className={cn(FILE_BOX.base, invalid && FILE_BOX.invalid)}
    >
      <Upload />
      <span>
        <span className={cn(FILE_BOX.name, '!block')}>
          {file ? file.name : 'Attach a file'}
        </span>
        <span className={cn(TEXT.sub, '!block')}>
          {file ? 'Choose a file to replace it' : hint}
        </span>
      </span>
      <input
        id={id}
        type="file"
        accept={accept}
        onChange={(event) => {
          onFile(event.target.files?.[0] ?? null);
          event.target.value = '';
        }}
      />
    </label>
  );
}

/** The footer's Cancel button. */
export function TrackingCancelButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className={cn(BUTTON.base, BUTTON.outline)}
      onClick={onClick}
    >
      Cancel
    </button>
  );
}

/** The footer's main action. */
export function TrackingPrimaryButton({
  children,
  onClick,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={cn(BUTTON.base, BUTTON.primary)}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

/**
 * The Tracking console's button: blue (default), white outline, ghost or green, full size or
 * small. `asChild` styles a Link.
 */
export function TrackingButton({
  label,
  onClick,
  variant = 'default',
  size = 'default',
  disabled = false,
  title,
  className,
  asChild = false,
  ...rest
}: {
  label: React.ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'outline' | 'ghost' | 'green';
  size?: 'default' | 'sm' | 'xs';
  disabled?: boolean;
  title?: string;
  className?: string;
  asChild?: boolean;
  'aria-label'?: string;
}) {
  const classes = cn(
    BUTTON.base,
    variant === 'default' && BUTTON.primary,
    variant === 'outline' && BUTTON.outline,
    variant === 'ghost' && BUTTON.ghost,
    variant === 'green' && BUTTON.green,
    size !== 'default' && BUTTON.small,
    className
  );
  if (asChild && React.isValidElement<{ className?: string }>(label)) {
    return React.cloneElement(label, {
      className: cn(classes, label.props.className),
    });
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={classes}
      aria-label={rest['aria-label']}
    >
      {label}
    </button>
  );
}
