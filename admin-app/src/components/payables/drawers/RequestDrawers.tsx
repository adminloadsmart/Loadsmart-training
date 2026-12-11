'use client';

import * as React from 'react';
import { type ApLoad } from '@/lib/payables/ap-data';
import {
  useDecideApRequestMutation,
  useRaiseApRequestMutation,
  useWithdrawApRequestMutation,
} from '@/store/api/payablesApi';
import { fmtD, inr, inr2, lastRejected, money } from '@/lib/payables/ap-model';
import {
  ApDrawer,
  ApModal,
  Fld,
  Ic,
  Radios,
} from '@/components/payables/ui/ApUi';
import { useAp, useApRun } from '@/components/payables/ApStore';
import {
  ALERT,
  CARD,
  LAYOUT,
  MODAL,
  STATEMENT,
  SUB_HEADING_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { cn } from '@/lib/utils';
import { Cancel } from '@/components/payables/drawers/shared';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';

/* ---------- balance request ---------- */
export function RequestForm({
  load,
  isOpen,
}: {
  load: ApLoad;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [raiseRequest] = useRaiseApRequestMutation();
  const { run, busy } = useApRun();
  const loadMoney = money(load);
  const rejectedRequest = lastRejected(load);
  const bank = load.carrier.bank;
  const [mode, setMode] = React.useState<'full' | 'part'>('full');
  const [amount, setAmount] = React.useState('');
  const [note, setNote] = React.useState('');
  const [amountError, setAmountError] = React.useState<string>();
  const isPart = mode === 'part';
  const grossAmount = isPart ? Number(amount.trim()) || 0 : loadMoney.available;
  const tds = (grossAmount * loadMoney.t.rate) / 100;

  const save = () => {
    let gross = loadMoney.available;
    if (isPart) {
      gross = Number(amount.trim());
      const error =
        !gross || gross <= 0
          ? 'Enter an amount above zero.'
          : !Number.isInteger(gross)
            ? 'Use whole rupees.'
            : gross > loadMoney.available
              ? "Can't be more than " + inr(loadMoney.available) + '.'
              : undefined;
      setAmountError(error);
      if (error) return;
    }
    void run(
      () =>
        raiseRequest({
          loadId: load.id,
          // Leaving the amount out asks for everything available.
          body: {
            ...(isPart ? { amount: gross } : {}),
            ...(note.trim() ? { note: note.trim() } : {}),
          },
        }).unwrap(),
      () => {
        closeAll();
        toast('Sent to Super Admin');
      }
    );
  };

  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title={rejectedRequest ? 'Fix and resubmit' : 'Raise balance request'}
      sub={`${load.lr} · to Super Admin`}
      foot={
        <>
          <Cancel />
          <CommonButton
            size="lg"
            label={
              <>
                <Ic n="send" />
                Send to Super Admin
              </>
            }
            disabled={busy || loadMoney.available <= 0}
            onClick={save}
          />
        </>
      }
    >
      {rejectedRequest ? (
        <div className={cn(ALERT.base, ALERT.red)}>
          <Ic n="alert" />
          <div>
            <b>{rejectedRequest.no} rejected:</b> {rejectedRequest.reason}
            <div className="mt-[5.4px]">
              Change the deductions on the load first if needed, then resubmit.
            </div>
          </div>
        </div>
      ) : null}
      <div className={CARD.summary}>
        <div className={STATEMENT.base}>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>Balance before TDS</div>
            <div className={STATEMENT.amount}>{inr(loadMoney.before)}</div>
          </div>
          {loadMoney.requested ? (
            <div className={STATEMENT.row}>
              <div className={LAYOUT.fill}>Already requested</div>
              <div className={STATEMENT.amount}>
                − {inr(loadMoney.requested)}
              </div>
            </div>
          ) : null}
          <div className={cn(STATEMENT.row, STATEMENT.total)}>
            <div className={LAYOUT.fill}>Available to request</div>
            <div className={STATEMENT.amount}>{inr(loadMoney.available)}</div>
          </div>
        </div>
      </div>
      <Fld id="rqm" group req label="Request" className="mt-[14.4px]">
        <Radios
          name="rqmode"
          labelledBy="rqm-lab"
          value={mode}
          options={[
            ['full', 'Full balance'],
            ['part', 'Part of it'],
          ]}
          onChange={setMode}
        />
      </Fld>
      {isPart ? (
        <CommonInputText
          id="ramt"
          label="Amount to request"
          required
          error={amountError}
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      ) : null}
      <div className={cn(CARD.summary, '!mt-[14.4px]')}>
        <div className={STATEMENT.base}>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>Request</div>
            <div className={STATEMENT.amount}>{inr(grossAmount)}</div>
          </div>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>
              TDS {loadMoney.t.rate}%
              <div className={cn(TEXT.sub, STATEMENT.note)}>
                {loadMoney.t.why}
              </div>
            </div>
            <div className={STATEMENT.amount}>
              {loadMoney.t.rate ? '− ' + inr2(tds) : inr(0)}
            </div>
          </div>
          <div className={cn(STATEMENT.row, STATEMENT.total)}>
            <div className={LAYOUT.fill}>Net transfer</div>
            <div className={STATEMENT.amount}>{inr2(grossAmount - tds)}</div>
          </div>
        </div>
      </div>
      <div className={SUB_HEADING_CLASSES}>Pays to</div>
      {bank ? (
        <div className="text-[12.2px]">
          <b>{bank.holder}</b> · {bank.bank} ••{bank.last4} · {bank.ifsc}
        </div>
      ) : null}
      <Fld id="rnote" label="Note for Super Admin">
        <CommonTextarea
          id="rnote"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Fld>
    </ApDrawer>
  );
}

export function WithdrawModal({
  load,
  requestId,
  isOpen,
}: {
  load: ApLoad;
  requestId: string;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [withdraw] = useWithdrawApRequestMutation();
  const { run, busy } = useApRun();
  const requestNo =
    load.requests.find((r) => r.id === requestId)?.no ?? 'request';
  const confirm = () =>
    void run(
      () => withdraw({ loadId: load.id, requestId }).unwrap(),
      () => {
        closeAll();
        toast(`${requestNo} withdrawn`);
      }
    );
  return (
    <ApModal open={isOpen} onClose={closeAll}>
      <div className={MODAL.body}>
        <h2>Withdraw {requestNo}?</h2>
        <p>
          It leaves Super Admin&apos;s queue and the deductions unlock. You can
          raise it again.
        </p>
      </div>
      <div className={MODAL.foot}>
        <CommonButton
          variant="outline"
          size="lg"
          label="Keep request"
          onClick={closeAll}
        />
        <CommonButton
          variant="destructive"
          size="lg"
          label="Withdraw"
          isLoading={busy}
          onClick={confirm}
        />
      </div>
    </ApModal>
  );
}

/* ---------- super admin ---------- */
export function ApproveDrawer({
  load,
  requestId,
  isOpen,
}: {
  load: ApLoad;
  requestId: string;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [decide] = useDecideApRequestMutation();
  const { run, busy } = useApRun();
  const request = load.requests.find((x) => x.id === requestId);
  if (!request) return null;
  const bank = load.carrier.bank;
  const confirm = () =>
    void run(
      () =>
        decide({
          loadId: load.id,
          requestId,
          decision: 'approved',
        }).unwrap(),
      () => {
        closeAll();
        toast(`${request.no} approved. AP can record the payment`);
      }
    );
  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title="Approve balance request"
      sub={`${request.no} · ${load.lr} · ${load.carrier.name}`}
      foot={
        <>
          <Cancel />
          <CommonButton
            size="lg"
            label="Approve"
            isLoading={busy}
            loadingText="Approving…"
            onClick={confirm}
          />
        </>
      }
    >
      <div className={CARD.summary}>
        <div className={STATEMENT.base}>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>Requested</div>
            <div className={STATEMENT.amount}>{inr(request.gross)}</div>
          </div>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>TDS {request.tdsPercent}%</div>
            <div className={STATEMENT.amount}>
              {request.tds ? '− ' + inr2(request.tds) : inr(0)}
            </div>
          </div>
          <div className={cn(STATEMENT.row, STATEMENT.total)}>
            <div className={LAYOUT.fill}>Net transfer</div>
            <div className={STATEMENT.amount}>{inr2(request.net)}</div>
          </div>
        </div>
      </div>
      <div className={SUB_HEADING_CLASSES}>Pays to</div>
      <div className="text-[13px]">
        {bank ? (
          <>
            <b>{bank.holder}</b> · {bank.bank} ••{bank.last4} · {bank.ifsc}
          </>
        ) : (
          '—'
        )}
      </div>
      <div className={cn(TEXT.sub, '!mt-[10px]')}>
        Raised by {request.raisedBy} on {fmtD(request.raisedOn)}. They see the
        approval on the AP console.
      </div>
      {request.note ? (
        <>
          <div className={SUB_HEADING_CLASSES}>Note from AP</div>
          <div className="text-[13px]">{request.note}</div>
        </>
      ) : null}
    </ApDrawer>
  );
}

export function RejectDrawer({
  load,
  requestId,
  isOpen,
}: {
  load: ApLoad;
  requestId: string;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [decide] = useDecideApRequestMutation();
  const { run, busy } = useApRun();
  const request = load.requests.find((x) => x.id === requestId);
  const [rejectReason, setRejectReason] = React.useState('');
  const [reasonError, setReasonError] = React.useState<string>();
  if (!request) return null;
  const confirm = () => {
    const trimmedReason = rejectReason.trim();
    if (trimmedReason.length < 5) {
      setReasonError('Give AP a reason they can act on.');
      return;
    }
    void run(
      () =>
        decide({
          loadId: load.id,
          requestId,
          decision: 'rejected',
          reason: trimmedReason,
        }).unwrap(),
      () => {
        closeAll();
        toast(`${request.no} rejected and sent back to AP`);
      }
    );
  };
  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title="Reject balance request"
      sub={`${request.no} · ${load.lr} · goes back to ${request.raisedBy}`}
      foot={
        <>
          <Cancel />
          <CommonButton
            variant="destructive"
            size="lg"
            label="Reject request"
            isLoading={busy}
            onClick={confirm}
          />
        </>
      }
    >
      <Fld id="rj" label="Reason" req err={reasonError}>
        <CommonTextarea
          id="rj"
          value={rejectReason}
          aria-invalid={Boolean(reasonError)}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Fld>
    </ApDrawer>
  );
}
