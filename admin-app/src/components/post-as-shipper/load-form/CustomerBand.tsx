import * as React from 'react';
import { Search } from 'lucide-react';

import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { Chip } from '@/components/post-as-shipper/load-form/Chip';
import {
  POST_LOAD_COPY,
  RECENT_CUSTOMER_LIMIT,
  TITLE_MAX_LENGTH,
} from '@/data/post-load-form-content';
import { usePostLoadLookups } from '@/hooks/usePostLoadLookups';
import type { FormSectionProps } from '@/types/components/post-load-form';

export function CustomerBand({ form, onChange }: FormSectionProps) {
  const [search, setSearch] = React.useState(form.customer?.name ?? '');
  // A picked customer's name sits in the input; it is not a search then.
  const picked = form.customer !== null && search === form.customer.name;
  const query = picked ? '' : search.trim();
  const { customers } = usePostLoadLookups({ customerSearch: query });
  const visible = query ? customers : customers.slice(0, RECENT_CUSTOMER_LIMIT);

  return (
    <div className="flex flex-col gap-4 bg-muted/40 px-7 py-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_minmax(0,360px)] sm:items-start">
        <div>
          <h3 className="font-poppins text-[17px] font-semibold">
            {POST_LOAD_COPY.customerHeading}
          </h3>
          <p className="mt-1 text-[14px] text-muted-foreground">
            {POST_LOAD_COPY.customerDescription}
          </p>
        </div>
        <CommonInputText
          id="load-title"
          label={POST_LOAD_COPY.titleLabel}
          required
          maxLength={TITLE_MAX_LENGTH}
          placeholder={POST_LOAD_COPY.titlePlaceholder}
          value={form.title}
          onChange={(event) => onChange({ title: event.target.value })}
          className="h-12 bg-white"
        />
      </div>
      <div className="flex h-12 w-full items-center gap-2 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-muted-foreground">
        <Search className="size-4 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            if (form.customer) onChange({ customer: null, drop: null });
          }}
          aria-label={POST_LOAD_COPY.customerHeading}
          placeholder={POST_LOAD_COPY.customerSearchPlaceholder}
          className="w-full bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!query ? (
          <span className="text-[12px] font-semibold text-foreground">
            {POST_LOAD_COPY.recentLabel}
          </span>
        ) : null}
        {visible.map((customer) => (
          <Chip
            key={customer.id}
            label={customer.name}
            selected={form.customer?.id === customer.id}
            onClick={() => {
              const deselect = form.customer?.id === customer.id;
              onChange({ customer: deselect ? null : customer, drop: null });
              setSearch(deselect ? '' : customer.name);
            }}
          />
        ))}
      </div>
    </div>
  );
}
