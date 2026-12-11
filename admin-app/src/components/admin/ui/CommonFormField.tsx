import { Label } from '@/components/admin/ui/Label';
import { cn } from '@/lib/utils';
import type { CommonFormFieldProps } from '@/types/components/admin';

/**
 * Label + control + hint/error wrapper for controls that don't carry their
 * own label (dropdowns, searchable selects, textareas, choice cards).
 */
export function CommonFormField({
  label,
  htmlFor,
  required = false,
  aside,
  hint,
  error,
  children,
  className,
}: CommonFormFieldProps) {
  return (
    <div className={cn('flex w-full flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <Label
          htmlFor={htmlFor}
          className="flex items-center gap-1 text-foreground"
        >
          <span>{label}</span>
          {required ? (
            <span className="font-bold text-destructive" aria-hidden="true">
              *
            </span>
          ) : null}
        </Label>
        {aside ? (
          <span className="text-[11px] text-muted-foreground">{aside}</span>
        ) : null}
      </div>
      {children}
      {error ? (
        <span className="text-[11.5px] font-medium text-destructive">
          {error}
        </span>
      ) : hint ? (
        <span className="text-[11.5px] text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  );
}
