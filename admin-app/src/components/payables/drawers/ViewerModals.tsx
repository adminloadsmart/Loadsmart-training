'use client';

import * as React from 'react';
import { type ApLoad } from '@/lib/payables/ap-data';
import { fmtD, fmtDT, inr2 } from '@/lib/payables/ap-model';
import { ApModal, Ic } from '@/components/payables/ui/ApUi';
import { useAp } from '@/components/payables/ApStore';
import { useApFile } from '@/components/payables/useApFile';
import { KEY_VALUE_LIST_CLASSES, MODAL, TEXT } from '@/data/console-ui';
import { cn } from '@/lib/utils';
import { CommonButton } from '@/components/admin/ui/CommonButton';

/* ---------- document viewers ---------- */
/** The file itself: an image shown, anything else (a PDF) in a frame. */
function Preview({ fileKey, name }: { fileKey: string; name: string }) {
  const { urlOf } = useApFile();
  const [url, setUrl] = React.useState<string>();
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    let live = true;
    urlOf(fileKey).then(
      (next) => live && setUrl(next),
      () => live && setFailed(true)
    );
    return () => {
      live = false;
    };
  }, [fileKey, urlOf]);

  return (
    <div className="mt-[14px] text-center">
      {failed ? (
        <p>The preview is not available.</p>
      ) : !url ? (
        <p>Loading…</p>
      ) : /\.(jpe?g|png|webp)$/i.test(fileKey) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="max-w-full max-h-[320px] rounded-[8px]"
          src={url}
          alt={name}
        />
      ) : (
        <iframe className="w-full h-[320px] border-0" src={url} title={name} />
      )}
    </div>
  );
}

function ViewerFoot({ fileKey }: { fileKey: string }) {
  const { closeAll } = useAp();
  const file = useApFile();
  return (
    <div className={MODAL.foot}>
      <CommonButton
        variant="outline"
        size="lg"
        label="Close"
        onClick={closeAll}
      />
      <CommonButton
        size="lg"
        label={
          <>
            <Ic n="dl" />
            Download
          </>
        }
        onClick={() => file.open(fileKey)}
      />
    </div>
  );
}

function ViewerHead({ title, sub }: { title: string; sub: string }) {
  const { closeAll } = useAp();
  return (
    <div className="flex gap-[10.8px] items-start">
      <div className="flex-1">
        <h2>{title}</h2>
        <p className="!mt-[3.6px]">{sub}</p>
      </div>
      <CommonButton
        variant="outline"
        size="icon"
        label={<Ic n="x" className="size-5" />}
        onClick={closeAll}
        aria-label="Close"
      />
    </div>
  );
}

export function AdviceModal({
  load,
  requestId,
  paymentId,
  isOpen,
}: {
  load: ApLoad;
  requestId: string;
  paymentId: string;
  isOpen: boolean;
}) {
  const { closeAll } = useAp();
  const request = load.requests.find((x) => x.id === requestId);
  const payment = request?.payments.find((x) => x.id === paymentId);
  if (!request || !payment) return null;
  return (
    <ApModal open={isOpen} onClose={closeAll} wide>
      <div className={MODAL.body}>
        <ViewerHead
          title={payment.advice}
          sub={`Payment advice · ${request.no} · ${load.lr}`}
        />
        {isOpen ? (
          <Preview fileKey={payment.adviceKey} name={payment.advice} />
        ) : null}
        <dl className={cn(KEY_VALUE_LIST_CLASSES, '!mt-[14.4px]')}>
          <dt>Amount</dt>
          <dd>{inr2(payment.amount)}</dd>
          <dt>UTR</dt>
          <dd className={TEXT.mono}>{payment.utr}</dd>
          <dt>Mode</dt>
          <dd>{payment.mode}</dd>
          <dt>Paid on</dt>
          <dd>{fmtD(payment.paidOn)}</dd>
          <dt>Recorded by</dt>
          <dd>
            {payment.by} · {fmtDT(payment.at)}
          </dd>
        </dl>
      </div>
      <ViewerFoot fileKey={payment.adviceKey} />
    </ApModal>
  );
}

export function DocModal({
  load,
  docId,
  isOpen,
}: {
  load: ApLoad;
  docId: string;
  isOpen: boolean;
}) {
  const { closeAll } = useAp();
  const doc = load.docs.find((x) => x.id === docId);
  if (!doc) return null;
  return (
    <ApModal open={isOpen} onClose={closeAll} wide>
      <div className={MODAL.body}>
        <ViewerHead
          title={doc.name}
          sub={`${load.lr} · ${doc.by} · ${fmtD(doc.on)}`}
        />
        {isOpen ? <Preview fileKey={doc.fileKey} name={doc.name} /> : null}
      </div>
      <ViewerFoot fileKey={doc.fileKey} />
    </ApModal>
  );
}
