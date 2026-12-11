'use client';

import * as React from 'react';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import {
  BUTTON,
  DOCUMENT_ICON,
  ELR_CARD,
  INPUT_CLASSES,
  LAYOUT,
  TEXT,
} from '@/data/console-ui';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import { useIssueLoadElrMutation } from '@/store/api/loadsmartOpsApi';
import type {
  DocumentsTabProps,
  TrackingDocument,
} from '@/types/components/tracking';

/** No e-LR yet: why it can't be made, or Generate, which asks for the package count. */
export function ElrGenerateCard({
  load,
  invoice,
}: {
  load: DocumentsTabProps['detail']['load'];
  invoice: TrackingDocument | undefined;
}) {
  const [packages, setPackages] = React.useState('');
  const [askingPackages, setAskingPackages] = React.useState(false);
  const [packagesTried, setPackagesTried] = React.useState(false);
  const [issueElr, { isLoading: isIssuing }] = useIssueLoadElrMutation();
  const closePackages = () => {
    setAskingPackages(false);
    setPackagesTried(false);
    setPackages('');
  };
  const packagesError =
    packagesTried && !(Number(packages) > 0)
      ? 'Enter the number of packages.'
      : undefined;

  const generateElr = async () => {
    const count = Number(packages);
    setPackagesTried(true);
    if (!Number.isInteger(count) || count <= 0) return;
    try {
      await issueElr({ loadId: load.id, body: { packages: count } }).unwrap();
      closePackages();
      toast.success('e-LR generated', {
        description: `e-LR made for ${load.loadNo}.`,
      });
    } catch (error) {
      toast.error('Could not generate the e-LR', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const atLoadingPointOrLater = ![
    'truck_assigned',
    'in_transit_loading',
  ].includes(load.rawStatus);
  const elrBlock = !atLoadingPointOrLater
    ? "The truck hasn't reached the loading point yet."
    : invoice?.approved
      ? null
      : "Needs the shipper's goods invoice, approved, before the e-LR can be generated.";

  return (
    <div className={cn(ELR_CARD.base, ELR_CARD.none)}>
      <span className={DOCUMENT_ICON.base}>
        <FileText />
      </span>
      <div className={LAYOUT.fill}>
        <div className={TEXT.strong}>e-LR</div>
        <div className={TEXT.sub}>
          Generate the e-LR from the load.{elrBlock ? ` ${elrBlock}` : ''}
        </div>
      </div>
      <button
        type="button"
        className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
        disabled={Boolean(elrBlock) || isIssuing}
        title={elrBlock ?? undefined}
        onClick={() => setAskingPackages(true)}
      >
        <FileText />
        {isIssuing ? 'Generating…' : 'Generate e-LR'}
      </button>

      {askingPackages ? (
        <TrackingDrawer
          open
          onClose={closePackages}
          title="Generate e-LR"
          subtitle={load.loadNo}
          footer={
            <>
              <TrackingCancelButton onClick={closePackages} />
              <TrackingPrimaryButton
                onClick={() => void generateElr()}
                disabled={isIssuing}
              >
                {isIssuing ? 'Generating…' : 'Generate e-LR'}
              </TrackingPrimaryButton>
            </>
          }
        >
          <TrackingField
            id="elr-new-packages"
            label="Number of packages"
            required
            error={packagesError}
          >
            <input
              id="elr-new-packages"
              inputMode="numeric"
              autoFocus
              value={packages}
              onChange={(event) =>
                setPackages(event.target.value.replace(/\D/g, '').slice(0, 6))
              }
              aria-invalid={Boolean(packagesError)}
              className={INPUT_CLASSES}
            />
          </TrackingField>
        </TrackingDrawer>
      ) : null}
    </div>
  );
}
