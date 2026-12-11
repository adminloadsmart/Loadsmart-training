'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

import { Input } from '@/components/admin/ui/Input';
import { cn } from '@/lib/utils';
import type { CommonSearchableSelectProps } from '@/types/components/admin';

const MENU_MAX_HEIGHT = 280;
const MENU_GAP = 4;
const VIEWPORT_MARGIN = 8;

type MenuStyle = {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  hidden: boolean;
};

// A single input that doubles as its own search box (matches the shipper app's
// CommonSearchableSelect): click/focus turns the selected label into a query field and
// floats the option list under it in a portal, so it isn't clipped by a drawer's
// overflow and can cover a sticky footer instead of pushing the field's own height around.
export function CommonSearchableSelect({
  value,
  onValueChange,
  options,
  onSearchChange,
  loading = false,
  placeholder = 'Select an Option',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No Matches Found',
  ariaLabel,
  id,
  disabled,
  invalid,
  className,
  triggerClassName,
  onBlur,
}: CommonSearchableSelectProps) {
  const generatedId = React.useId();
  const listboxId = `${id ?? generatedId}-listbox`;

  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const [menuStyle, setMenuStyle] = React.useState<MenuStyle | null>(null);
  const [portalTarget, setPortalTarget] = React.useState<HTMLElement | null>(
    null
  );

  const selected = options.find((option) => option.value === value);

  const filteredOptions = onSearchChange
    ? options
    : options.filter((option) =>
        option.label.toLowerCase().includes(query.toLowerCase())
      );

  const updateMenuPosition = React.useCallback(() => {
    const anchor = inputRef.current;
    const rect = anchor?.getBoundingClientRect();
    if (!anchor || !rect) return;

    // Clip against the nearest scrolling ancestor, not just the viewport, so the menu
    // hides instead of floating over a sticky header once the field scrolls away.
    let clipTop = 0;
    let clipBottom = window.innerHeight;
    for (let node = anchor.parentElement; node; node = node.parentElement) {
      const { overflowY } = window.getComputedStyle(node);
      if (overflowY === 'visible') continue;
      const nodeRect = node.getBoundingClientRect();
      clipTop = Math.max(clipTop, nodeRect.top);
      clipBottom = Math.min(clipBottom, nodeRect.bottom);
    }

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp =
      spaceBelow < Math.min(MENU_MAX_HEIGHT, 240) && spaceAbove > spaceBelow;
    const maxHeight = Math.min(
      MENU_MAX_HEIGHT,
      (openUp ? spaceAbove : spaceBelow) - MENU_GAP - VIEWPORT_MARGIN
    );

    setMenuStyle({
      left: rect.left,
      width: rect.width,
      top: openUp ? undefined : rect.bottom + MENU_GAP,
      bottom: openUp ? window.innerHeight - rect.top + MENU_GAP : undefined,
      maxHeight: Math.max(maxHeight, 96),
      hidden: rect.bottom <= clipTop || rect.top >= clipBottom,
    });
  }, []);

  const resetQuery = React.useCallback(() => {
    setQuery('');
    onSearchChange?.('');
  }, [onSearchChange]);

  const openList = () => {
    if (disabled) return;
    setIsOpen(true);
    setHighlightedIndex(0);
    resetQuery();
  };

  const closeList = React.useCallback(() => {
    setIsOpen(false);
    resetQuery();
    onBlur?.();
  }, [resetQuery, onBlur]);

  const toggleList = () => {
    if (isOpen) {
      closeList();
    } else {
      inputRef.current?.focus();
      openList();
    }
  };

  const selectOption = (optionValue: string) => {
    onValueChange(optionValue);
    setIsOpen(false);
    resetQuery();
  };

  const handleQueryChange = (next: string) => {
    setQuery(next);
    setHighlightedIndex(0);
    onSearchChange?.(next);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (event.key === 'ArrowDown' || event.key === 'Enter') {
        event.preventDefault();
        openList();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((index) =>
        Math.min(index + 1, filteredOptions.length - 1)
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const highlighted = filteredOptions[highlightedIndex];
      if (highlighted) selectOption(highlighted.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeList();
    }
  };

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    // Inside a modal dialog (drawer), Radix sets `pointer-events: none` on <body> and
    // blocks wheel scrolling outside the dialog, so a menu portaled to <body> can't be
    // clicked or scrolled. Portal into the dialog itself; `position: fixed` still
    // places it against the viewport and escapes the drawer's overflow clipping.
    setPortalTarget(
      containerRef.current?.closest<HTMLElement>('[role="dialog"]') ??
        document.body
    );
    updateMenuPosition();
    const handleReposition = () => updateMenuPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const renderMenu = () => {
    if (!isOpen || !menuStyle || !portalTarget) return null;

    return createPortal(
      <ul
        ref={listRef}
        id={listboxId}
        role="listbox"
        style={{
          position: 'fixed',
          left: menuStyle.left,
          width: menuStyle.width,
          top: menuStyle.top,
          bottom: menuStyle.bottom,
          maxHeight: menuStyle.maxHeight,
          visibility: menuStyle.hidden ? 'hidden' : undefined,
        }}
        className="z-50 overflow-auto rounded-md border border-input bg-popover p-1 text-sm text-popover-foreground shadow-md"
      >
        {loading ? (
          <li className="flex items-center gap-2 px-3 py-2.5 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Searching…
          </li>
        ) : filteredOptions.length === 0 ? (
          <li className="px-3 py-2.5 text-muted-foreground">{emptyMessage}</li>
        ) : (
          filteredOptions.map((option, index) => (
            <li key={option.value}>
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => selectOption(option.value)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left',
                  index === highlightedIndex && 'bg-accent'
                )}
              >
                <span className="flex-1 truncate">{option.label}</span>
                {option.value === value ? (
                  <Check className="size-4 shrink-0" />
                ) : null}
              </button>
            </li>
          ))
        )}
      </ul>,
      portalTarget
    );
  };

  return (
    <div className={cn('relative', className)} ref={containerRef}>
      <Input
        ref={inputRef}
        id={id}
        aria-label={ariaLabel}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        autoComplete="off"
        placeholder={isOpen ? searchPlaceholder : placeholder}
        value={isOpen ? query : (selected?.label ?? value)}
        onChange={(event) => handleQueryChange(event.target.value)}
        onFocus={openList}
        onBlur={closeList}
        onKeyDown={handleKeyDown}
        className={cn(
          'cursor-pointer pr-9',
          invalid && 'border-destructive',
          triggerClassName
        )}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={toggleList}
        className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center justify-center disabled:pointer-events-none"
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        ) : isOpen ? (
          <ChevronUp className="size-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="size-4 text-muted-foreground" />
        )}
      </button>

      {renderMenu()}
    </div>
  );
}
