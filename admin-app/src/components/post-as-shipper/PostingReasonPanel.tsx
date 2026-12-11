import * as React from 'react';
import { Paperclip } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { Label } from '@/components/admin/ui/Label';
import { AnalyticsPanel } from '@/components/analytics/AnalyticsPanel';
import {
  POST_AS_SHIPPER_PAGE,
  REQUEST_SOURCE_OPTIONS,
} from '@/data/post-as-shipper-content';
import {
  validateFileForPurpose,
  acceptForPurpose,
} from '@/data/upload-policies';
import type { PostingReasonPanelProps } from '@/types/components/post-as-shipper';

export function PostingReasonPanel({
  form,
  onChange,
  shipperName,
  onOpenAccount,
}: PostingReasonPanelProps) {
  const proofInputRef = React.useRef<HTMLInputElement>(null);
  const pickProof = (file: File | undefined) => {
    if (!file) return;
    const error = validateFileForPurpose(file, 'loads/posting-request');
    if (error) {
      toast.error('Proof not accepted', { description: error });
      return;
    }
    onChange({ ...form, proofFile: file });
  };
  return (
    <AnalyticsPanel>
      <div className="flex flex-col gap-4 px-6 pb-6">
        <div className="flex flex-col gap-1.5">
          <Label className="flex items-center gap-1">
            {POST_AS_SHIPPER_PAGE.requestSourceLabel}
            <span className="font-bold text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <CommonDropdown
            value={form.requestSource}
            onValueChange={(requestSource) =>
              onChange({ ...form, requestSource })
            }
            options={REQUEST_SOURCE_OPTIONS}
            placeholder={POST_AS_SHIPPER_PAGE.requestSourcePlaceholder}
            ariaLabel={POST_AS_SHIPPER_PAGE.requestSourceLabel}
          />
        </div>
        <CommonInputText
          id="posting-from"
          label={POST_AS_SHIPPER_PAGE.fromLabel}
          placeholder={POST_AS_SHIPPER_PAGE.fromPlaceholder}
          required
          value={form.from}
          onChange={(event) => onChange({ ...form, from: event.target.value })}
        />
        <div className="flex flex-col gap-1.5">
          <Label className="flex items-center gap-1">
            {POST_AS_SHIPPER_PAGE.proofLabel}
            <span className="font-bold text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <input
            ref={proofInputRef}
            type="file"
            accept={acceptForPurpose('loads/posting-request')}
            className="hidden"
            onChange={(event) => {
              pickProof(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <div className="flex items-center gap-2">
            <CommonButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => proofInputRef.current?.click()}
              label={
                <>
                  <Paperclip className="size-3.5" />
                  {form.proofFile
                    ? POST_AS_SHIPPER_PAGE.proofReplace
                    : POST_AS_SHIPPER_PAGE.proofAttach}
                </>
              }
            />
            {form.proofFile ? (
              <span className="truncate text-[12px] text-muted-foreground">
                {form.proofFile.name}
              </span>
            ) : null}
          </div>
          <p className="text-[11.5px] text-muted-foreground">
            {POST_AS_SHIPPER_PAGE.proofHint}
          </p>
        </div>
        <p className="text-[12px] text-muted-foreground">
          {POST_AS_SHIPPER_PAGE.reasonNote}
        </p>
        <CommonButton
          type="button"
          size="default"
          className="w-full"
          disabled={!shipperName}
          onClick={onOpenAccount}
          label={
            shipperName
              ? `Open ${shipperName}' account`
              : POST_AS_SHIPPER_PAGE.openAccountFallback
          }
        />
      </div>
    </AnalyticsPanel>
  );
}
