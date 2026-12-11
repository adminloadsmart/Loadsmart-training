'use client';

import { PodImages } from '@/components/tracking/detail/pod/PodImages';
import {
  KEY_VALUE_GRID,
  SECTION_HEADING_CLASSES,
  TEXT,
} from '@/data/console-ui';
import type { PodDeliveryTabProps, PodFile } from '@/types/components/tracking';

/** A delivered load: the outcome, when it was recorded and the POD. */
export function DeliveredSummary({
  detail,
  files,
}: {
  detail: PodDeliveryTabProps['detail'];
  files: { front?: PodFile; back?: PodFile };
}) {
  const { load, pod } = detail;
  const issues = load.rawStatus === 'delivered_with_issues';
  return (
    <div>
      <div className={KEY_VALUE_GRID.base}>
        {[
          [
            'Outcome',
            issues ? (
              <span key="o" className={TEXT.danger}>
                With issues
              </span>
            ) : (
              'Without issues'
            ),
          ],
          [
            'Recorded',
            detail.journey
              .slice()
              .reverse()
              .find((step) => step.status.startsWith('delivered'))?.at
              ? new Date(
                  detail.journey
                    .slice()
                    .reverse()
                    .find((step) => step.status.startsWith('delivered'))!.at
                ).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—',
          ],
          ['Sent to', 'Payables and Receivables'],
        ].map(([label, value]) => (
          <div key={String(label)} className={KEY_VALUE_GRID.box}>
            <div className={KEY_VALUE_GRID.label}>{label}</div>
            <div className={KEY_VALUE_GRID.value}>{value}</div>
          </div>
        ))}
      </div>
      <h3 className={SECTION_HEADING_CLASSES}>POD image</h3>
      {pod ? (
        <PodImages pod={pod} files={files} />
      ) : (
        <div className={TEXT.sub}>No POD image on file.</div>
      )}
    </div>
  );
}
