'use client';

import { Search } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { CommonSearchInputProps } from '@/types/components/admin';

export function CommonSearchInput({
  value,
  onChange,
  placeholder,
  className,
  inputClassName,
}: CommonSearchInputProps) {
  return (
    <div
      className={cn(
        'ml-auto flex min-w-[250px] items-center gap-2 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-muted-foreground shadow-sm',
        className
      )}
    >
      <Search className="h-4 w-4 shrink-0" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          'w-full bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground',
          inputClassName
        )}
      />
    </div>
  );
}
