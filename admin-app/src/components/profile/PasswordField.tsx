import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';

import { Input } from '@/components/admin/ui/Input';
import { Label } from '@/components/admin/ui/Label';
import { cn } from '@/lib/utils';

export function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  disabled,
  error,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="flex w-full flex-col gap-1.5">
      <Label
        htmlFor={id}
        className="text-[12px] leading-4 font-semibold text-[#334155]"
      >
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            'h-[39px] rounded-[6px] bg-white pl-3 pr-10 text-[14px] leading-[18px] font-normal text-[#0F172A] placeholder:text-[#94A3B8]',
            error
              ? 'border-destructive'
              : 'border-[#CBD5E1] focus-visible:border-[#2563EB]'
          )}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-0 top-0 flex h-[39px] w-10 items-center justify-center text-[#94A3B8]"
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
        >
          {visible ? (
            <EyeOff className="size-4" strokeWidth={1.4} />
          ) : (
            <Eye className="size-4" strokeWidth={1.4} />
          )}
        </button>
      </div>
      {error ? (
        <span className="text-[11.5px] font-medium text-destructive">
          {error}
        </span>
      ) : null}
    </div>
  );
}
