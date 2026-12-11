'use client';

import { Download, FileText } from 'lucide-react';
import { toast } from 'sonner';

import { BUTTON, LAYOUT, REQUEST, TEXT, TIMELINE } from '@/data/console-ui';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn, formatInr } from '@/lib/utils';
import { useLazyGetFileByKeyQuery } from '@/store/api/storageApi';
import type {
  ChargesAdvanceTabProps,
  PaymentRequest,
} from '@/types/components/tracking';

/** Raised, approved, paid. */
export function AdvanceTimeline({
  raised,
  request,
}: {
  raised: NonNullable<ChargesAdvanceTabProps['detail']['advance']>;
  /** The advance's payment request: when it was raised, its UTR and proof. */
  request: PaymentRequest | undefined;
}) {
  const statusRaised =
    raised && (raised.status === 'requested' || raised.status === 'raised');
  const [resolveFile, { isFetching: openingProof }] =
    useLazyGetFileByKeyQuery();

  /** Signed links expire after a few minutes, so a fresh one is fetched on each open. */
  const openProof = async (fileKey: string) => {
    try {
      const { downloadUrl } = await resolveFile(fileKey).unwrap();
      if (!downloadUrl) throw new Error('The payment proof is not available');
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error('Could not open the payment proof', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <ul className={TIMELINE.base}>
      <li>
        <span className={cn(TIMELINE.dot, TIMELINE.dotOk)} />
        <div data-slot="title" className={TIMELINE.title}>
          Raised
        </div>
        {request?.raisedAt ? (
          <div className={TIMELINE.meta}>{request.raisedAt}</div>
        ) : null}
      </li>
      <li>
        <span
          className={cn(
            TIMELINE.dot,
            statusRaised || raised.status === 'on_hold'
              ? TIMELINE.dotWait
              : TIMELINE.dotOk
          )}
        />
        <div data-slot="title" className={TIMELINE.title}>
          {statusRaised ? 'Super Admin approval' : 'Approved by Super Admin'}
        </div>
        {statusRaised ? <div className={TIMELINE.meta}>Waiting</div> : null}
      </li>
      <li>
        <span
          className={cn(
            TIMELINE.dot,
            raised.status === 'paid' && TIMELINE.dotOk
          )}
        />
        <div data-slot="title" className={TIMELINE.title}>
          {raised.status === 'paid'
            ? 'Payment recorded'
            : 'Tracking follows up with accounts and records the payment'}
        </div>
        {raised.status === 'paid' ? (
          <div className={REQUEST.payment}>
            <div className={LAYOUT.fill}>
              <div className={cn(TEXT.strong, TEXT.numeric)}>
                {formatInr(raised.net)}
              </div>
              {request?.utr ? (
                <div className={TEXT.sub}>
                  UTR{' '}
                  <span className={cn(TEXT.mono, 'text-[12.5px]')}>
                    {request.utr}
                  </span>
                </div>
              ) : null}
              {request?.proofFileKey ? (
                <button
                  type="button"
                  className={BUTTON.fileChip}
                  disabled={openingProof}
                  onClick={() => void openProof(request.proofFileKey!)}
                >
                  <FileText />
                  <span>{openingProof ? 'Opening…' : 'Payment proof'}</span>
                  <Download />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </li>
    </ul>
  );
}
