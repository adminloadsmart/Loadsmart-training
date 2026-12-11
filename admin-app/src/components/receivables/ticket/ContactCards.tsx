'use client';

import { ContactDrawer } from '@/components/receivables/drawers/ticket/ContactDrawer';
import { SH } from '@/components/receivables/data/records';
import { canAct, L } from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { fd } from '@/components/receivables/model/util';
import { Kv, LINK_BTN, Src } from '@/components/receivables/ui';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';

export const Phone = ({ v: value }: { v: string }) => (
  <>
    <span className="tabular-nums">{value}</span>
    <CommonCopyButton value={value} label={value} />
  </>
);

export function ChaseCard({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    shipper = SH[load.sh],
    isConsignee = ticket.kind === 'B' && load.paidBy === 'consignee',
    contact = load.conContact;
  return (
    <CommonSectionCard
      title={ticket.closed ? 'Shipper contacts' : 'Who to chase'}
      action={<Src>{isConsignee ? 'Entered by AR · ' : ''}Approval team</Src>}
    >
      <Kv
        rows={[
          isConsignee && [
            'Consignee',
            contact ? (
              <>
                <b>{contact.name}</b>
                <br />
                {contact.role}
                <br />
                <Phone v={contact.phone} />
                <br />
                {contact.email}
                <CommonCopyButton value={contact.email} label={contact.email} />
                {canAct(ticket) && (
                  <>
                    <br />
                    <Button
                      variant="ghost"
                      size="sm"
                      className={LINK_BTN}
                      onClick={open(<ContactDrawer t={ticket} />)}
                    >
                      Edit
                    </Button>
                  </>
                )}
              </>
            ) : (
              <>
                <Tag tone="amber" label="Contact missing" />
                {canAct(ticket) && (
                  <>
                    <br />
                    <Button
                      variant="ghost"
                      size="sm"
                      className={LINK_BTN}
                      onClick={open(<ContactDrawer t={ticket} />)}
                    >
                      Add consignee contact
                    </Button>
                  </>
                )}
              </>
            ),
          ],
          [
            isConsignee ? 'Shipper accounts' : 'Accounts',
            <>
              <b>{shipper.acc.name}</b>
              <br />
              <Phone v={shipper.acc.phone} />
              <br />
              {shipper.acc.email ? (
                <>
                  {shipper.acc.email}
                  <CommonCopyButton
                    value={shipper.acc.email}
                    label={shipper.acc.email}
                  />
                </>
              ) : (
                'No email on file'
              )}
            </>,
          ],
          !!shipper.sales.name && [
            'Loadsmart sales',
            <>
              {shipper.sales.name} · <Phone v={shipper.sales.phone} />
            </>,
          ],
        ]}
      />
    </CommonSectionCard>
  );
}

export function LoadCard({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    shipper = SH[load.sh],
    isOriginalPod = shipper.pod === 'original';
  return (
    <CommonSectionCard
      title="Load"
      action={<Src>Tracking · Shipper master</Src>}
    >
      <Kv
        rows={[
          ['Truck', load.truck],
          [
            'Driver',
            <>
              {load.driver} · <Phone v={load.drPhone} />
            </>,
          ],
          ['Lane', `${load.from} → ${load.to}`],
          ['Loaded', fd(load.loaded)],
          ['Delivered', load.delivered ? fd(load.delivered) : 'In transit'],
          !!load.podOn && [
            'POD remark',
            <Tag
              tone={
                load.remark === 'Delivered without issues' ? 'green' : 'amber'
              }
              label={String(load.remark)}
              key="r"
            />,
          ],
          ['POD term', isOriginalPod ? 'Original POD' : 'POD image'],
          [
            'Credit days',
            `${shipper.credit} after ${isOriginalPod ? 'original POD receipt' : 'invoice receipt'}`,
          ],
          ['Advance', load.adv ? load.adv + '%' : 'None, 0%'],
          [
            'Balance paid by',
            load.paidBy === 'consignee' ? (
              <Tag tone="amber" label="Consignee" />
            ) : (
              'Shipper'
            ),
          ],
        ]}
      />
    </CommonSectionCard>
  );
}
