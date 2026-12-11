'use client';

import * as React from 'react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  REFERRAL_CODE_FORMAT,
  generateReferralCode,
  todayDateString,
} from '@/data/referral-code-data';
import type { GenerateReferralDrawerProps } from '@/types/components/referral-codes';
import type { Staff } from '@/types/organisation';

function suggestCode(owner: Staff | undefined) {
  if (!owner) return '';
  return generateReferralCode(owner.fullName, owner.coverage);
}

// A salesperson can only hold one code at a time — 'active'/'upcoming' both
// count as "already has one"; 'expired'/'revoked' free them up for a new one.
function ownerHasLiveCode(staff: Staff) {
  return staff.referralCodes.some(
    (c) => c.status === 'active' || c.status === 'upcoming'
  );
}

export function GenerateReferralDrawer({
  open,
  onClose,
  salesStaff,
  submitting,
  onGenerate,
}: GenerateReferralDrawerProps) {
  const eligibleStaff = salesStaff.filter((s) => !ownerHasLiveCode(s));

  const [ownerId, setOwnerId] = React.useState(eligibleStaff[0]?.id ?? '');
  const [code, setCode] = React.useState(() => suggestCode(eligibleStaff[0]));
  const [validUntil, setValidUntil] = React.useState('');
  const [wasOpen, setWasOpen] = React.useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const first = eligibleStaff[0];
      setOwnerId(first?.id ?? '');
      setCode(suggestCode(first));
      setValidUntil('');
    }
  }

  if (!open) return null;

  const owner = eligibleStaff.find((s) => s.id === ownerId);
  const trimmedCode = code.trim().toUpperCase();
  const isCodeValid = REFERRAL_CODE_FORMAT.test(trimmedCode);
  const today = todayDateString();
  const isValidUntilValid = !validUntil || validUntil >= today;
  const canSubmit = !!owner && isCodeValid && isValidUntilValid && !submitting;

  const handleOwnerChange = (nextOwnerId: string) => {
    setOwnerId(nextOwnerId);
    setCode(suggestCode(eligibleStaff.find((s) => s.id === nextOwnerId)));
  };

  const handleSubmit = async () => {
    if (!canSubmit || !owner) return;
    await onGenerate({
      ownerUserId: owner.id,
      code: trimmedCode,
      validUntil: validUntil || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[85vh] w-[min(92vw,540px)] max-w-none flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-5 py-4 pr-12">
          <DialogTitle>Generate a Salesperson Code</DialogTitle>
          <DialogDescription>
            Auto-Built from Their Name & Territory — One Active Code Each
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-foreground">
              Salesperson <span className="text-destructive">*</span>
            </label>
            {eligibleStaff.length ? (
              <CommonDropdown
                value={ownerId}
                onValueChange={handleOwnerChange}
                ariaLabel="Salesperson"
                options={eligibleStaff.map((s) => ({
                  value: s.id,
                  label: `${s.fullName} — ${s.coverage}`,
                }))}
                triggerClassName="w-full"
              />
            ) : (
              <p className="text-[12.5px] text-muted-foreground">
                Every Salesperson Already has an Active or Upcoming Code —
                Revoke One First to Free Them Up for a New Code.
              </p>
            )}
          </div>

          <CommonInputText
            id="referral-code"
            label="Generated Code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            error={
              code.trim() && !isCodeValid
                ? '4-40 Chars: Uppercase Letters, Digits, - or _'
                : undefined
            }
            className="uppercase"
          />

          <CommonInputText
            id="referral-valid-until"
            label="Valid Until"
            type="date"
            min={today}
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            error={
              validUntil && !isValidUntilValid
                ? "Can't Be Before Today"
                : undefined
            }
          />
          <p className="text-[11.5px] text-muted-foreground">
            Starts Today. Leave Blank for No Expiry.
          </p>

          <CommonButton
            label="Generate & Activate"
            isLoading={submitting}
            loadingText="Generating…"
            className="mt-2 w-full"
            disabled={!canSubmit}
            onClick={handleSubmit}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
