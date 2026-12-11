'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  IdCard,
  Pencil,
  Phone,
  Plus,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { CommonConfirmDialog } from '@/components/admin/ui/CommonConfirmDialog';
import { BrokerDocumentDrawer } from '@/components/brokers/BrokerDocumentDrawer';
import { EditBankAccountDrawer } from '@/components/brokers/EditBankAccountDrawer';
import { EditBrokerDetailsDrawer } from '@/components/brokers/EditBrokerDetailsDrawer';
import { LogNoteDialog } from '@/components/brokers/LogNoteDialog';
import { PartnerDetailSkeleton } from '@/components/partners/PartnerDetailSkeleton';
import {
  ACTION_BTN,
  BackLink,
  DetailHeader,
  KeyRow,
  KpiTiles,
  Panel,
  TH,
  Tag,
} from '@/components/partners/PartnerParts';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  BROKER_DOCUMENT_TYPES,
  BROKER_STATUS,
  activityLine,
  advanceLabel,
  brokerKpis,
  brokerMetaLine,
  brokerStatusLabel,
  carrierPaymentTag,
  claimedLaneChips,
  documentNumberLabel,
  documentValidity,
  formatAadhaar,
  formatPhone,
  originalPodTag,
} from '@/lib/brokers';
import { formatDateTime, formatRupees } from '@/lib/loadsmart-ops/format';
import {
  useDeleteBrokerDocumentMutation,
  useGetBrokerQuery,
} from '@/store/api/loadsmartOpsApi';
import type { BrokerActivity, BrokerDocument } from '@/types/loadsmart-ops';

const EMPTY = 'text-[14.5px] text-muted-foreground';
const LINK_BTN =
  'inline-flex items-center gap-1.5 text-[14px] font-medium text-primary hover:underline';
const ICON_BTN =
  'rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground';

/** Events where the broker is on the load, so its page is worth opening. */
const LINKED_KINDS = new Set<BrokerActivity['kind']>([
  'bid_won',
  'truck_placed',
  'advance_paid',
  'balance_paid',
  'truck_cancelled',
]);

const loadHref = (loadId: string) => `/tracking/${loadId}`;

export function BrokerDetail({ id }: { id: string }) {
  const router = useRouter();
  const { data: broker, isLoading, error } = useGetBrokerQuery(id);
  const [deleteDocument, { isLoading: deleting }] =
    useDeleteBrokerDocumentMutation();
  const [editOpen, setEditOpen] = React.useState(false);
  const [noteOpen, setNoteOpen] = React.useState(false);
  const [bankOpen, setBankOpen] = React.useState(false);
  const [docDrawer, setDocDrawer] = React.useState<{
    open: boolean;
    document: BrokerDocument | null;
  }>({ open: false, document: null });
  const [docToDelete, setDocToDelete] = React.useState<BrokerDocument | null>(
    null
  );

  if (isLoading)
    return (
      <PartnerDetailSkeleton backHref="/brokers" backLabel="Back to Brokers" />
    );

  if (!broker) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink href="/brokers" label="Back to Brokers" />
        <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center text-[14.5px] text-muted-foreground">
          {error
            ? `Could not load this broker. ${getApiErrorMessage(error)}`
            : 'Broker not found.'}
        </div>
      </div>
    );
  }

  const phone = formatPhone(broker.phone);
  const hasBank = !!(broker.bank.accountNumber || broker.bank.upiId);

  const confirmDelete = async () => {
    if (!docToDelete) return;
    try {
      await deleteDocument({
        brokerId: broker.id,
        documentId: docToDelete.id,
      }).unwrap();
      toast.success('Document removed');
      setDocToDelete(null);
    } catch (err) {
      toast.error('Could not remove the document', {
        description: getApiErrorMessage(err),
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/brokers" label="Back to Brokers" />

      <DetailHeader
        name={broker.brokerName}
        tag={
          <Tag
            label={brokerStatusLabel(broker)}
            tone={BROKER_STATUS[broker.status].tone}
          />
        }
        extraTag={
          broker.isOnWhatsapp ? (
            <Tag label="WhatsApp opted in" tone="muted" />
          ) : null
        }
        meta={brokerMetaLine(broker)}
        actions={
          <>
            <a
              href={`tel:${broker.phone.replace(/\s/g, '')}`}
              className={ACTION_BTN}
            >
              <Phone className="size-4" />
              Call {broker.contactName}
            </a>
            <button
              type="button"
              className={ACTION_BTN}
              onClick={() => setNoteOpen(true)}
            >
              <SquarePen className="size-4" />
              Log note
            </button>
            <button
              type="button"
              className={ACTION_BTN}
              onClick={() => setEditOpen(true)}
            >
              <SquarePen className="size-4" />
              Edit added details
            </button>
            <Link
              href={`/drivers?brokerId=${broker.id}`}
              className={ACTION_BTN}
            >
              <IdCard className="size-4" />
              Drivers
            </Link>
          </>
        }
      />

      <KpiTiles items={brokerKpis(broker)} />

      <Panel
        title="Recent loads placed"
        flush
        aside={
          <Link
            href="/all-loads"
            className="text-[14px] font-medium text-primary hover:underline"
          >
            All loads
          </Link>
        }
      >
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b border-border bg-head-table">
                {[
                  'Load',
                  'Route / lane',
                  'Truck',
                  'Carrier rate',
                  'Original POD',
                ].map((h) => (
                  <th key={h} className={TH}>
                    {h}
                  </th>
                ))}
                <th className={TH}>Payment</th>
              </tr>
            </thead>
            <tbody>
              {broker.recentLoads.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`px-6 py-8 text-center ${EMPTY}`}>
                    No loads placed with this broker yet.
                  </td>
                </tr>
              ) : (
                broker.recentLoads.map((l) => {
                  const pod = originalPodTag(l);
                  const payment = carrierPaymentTag(l);
                  return (
                    <tr
                      key={l.loadId}
                      role="link"
                      tabIndex={0}
                      aria-label={`Open ${l.code}`}
                      onClick={() => router.push(loadHref(l.loadId))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') router.push(loadHref(l.loadId));
                      }}
                      className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                    >
                      <td className="px-6 py-5 text-[14.5px] font-semibold text-primary">
                        {l.code}
                      </td>
                      <td className="px-6 py-5 text-[14.5px]">
                        {l.fromCity ?? '—'}{' '}
                        <span className="text-muted-foreground">↗</span>{' '}
                        {l.toCity ?? '—'}
                      </td>
                      <td className="px-6 py-5 text-[14.5px]">
                        <b>{l.vehicleNumber ?? 'Truck not assigned'}</b>
                        {l.truckType ? (
                          <span className="text-muted-foreground">
                            {' '}
                            · {l.truckType}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-6 py-5 text-[14.5px] font-semibold">
                        {formatRupees(l.carrierTrip)}
                      </td>
                      <td className="px-6 py-5">
                        <Tag label={pod.label} tone={pod.tone} />
                      </td>
                      <td className="px-6 py-5">
                        <Tag label={payment.label} tone={payment.tone} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_520px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="What they source">
            <div className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Truck types
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {broker.truckSources.length ? (
                broker.truckSources.map((t) => (
                  <span
                    key={t}
                    className="rounded-lg bg-muted px-3.5 py-2 text-[14.5px]"
                  >
                    {t}
                  </span>
                ))
              ) : (
                <span className={EMPTY}>None recorded</span>
              )}
            </div>
            <div className="mt-6 text-[12.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Claimed lanes
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {claimedLaneChips(broker.lane).map((t) => (
                <span
                  key={t}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-[14.5px] text-blue-700"
                >
                  {t}
                </span>
              ))}
            </div>
          </Panel>

          <Panel
            title="Added by Loadsmart"
            aside={
              <div className="flex items-center gap-4">
                <Tag label="Approval & Sales fills these" tone="muted" />
                <button
                  type="button"
                  className="text-[14px] font-medium text-primary hover:underline"
                  onClick={() => setEditOpen(true)}
                >
                  Edit added details
                </button>
              </div>
            }
          >
            <KeyRow
              label="Trucker salesperson"
              sub={
                broker.added.truckerSalesPhone ? (
                  <span className="text-primary">
                    {formatPhone(broker.added.truckerSalesPhone)}
                  </span>
                ) : undefined
              }
            >
              {broker.added.truckerSalesName ?? '—'}
            </KeyRow>
            <KeyRow
              label="Carrier advance terms"
              sub={
                <span className="text-muted-foreground">
                  85% or 80% requires Super Admin approval
                </span>
              }
            >
              <span className="rounded-md bg-muted px-3 py-1">
                {advanceLabel(broker.added)}
              </span>
            </KeyRow>
            <KeyRow label="Preferred lanes">
              {broker.added.preferredLanes.length
                ? broker.added.preferredLanes
                    .map((l) => `${l.fromCity} → ${l.toCity}`)
                    .join(', ')
                : '—'}
            </KeyRow>
            <div className="border-t border-border pt-3.5 text-[14.5px] text-muted-foreground">
              Placement note
            </div>
            <p className="mt-2 whitespace-pre-line rounded-xl border border-border bg-muted/40 px-4 py-3.5 text-[14.5px] leading-relaxed">
              {broker.added.noteForPlacement ?? (
                <span className="text-muted-foreground">No note yet.</span>
              )}
            </p>
          </Panel>

          <Panel
            title="Identity"
            aside={
              <Tag
                label={
                  broker.pan?.verified
                    ? 'From onboarding · Verified'
                    : 'From onboarding'
                }
                tone="muted"
              />
            }
          >
            <KeyRow
              label="Contact"
              sub={<span className="text-primary">{phone}</span>}
            >
              {broker.contactName}
            </KeyRow>
            <KeyRow label="Type">{broker.businessType ?? '—'}</KeyRow>
            <KeyRow
              label="PAN"
              sub={
                broker.pan?.verified ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <Check className="size-3.5" />
                    PAN API · active verified
                  </span>
                ) : undefined
              }
            >
              <b>{broker.pan?.number ?? '—'}</b>
            </KeyRow>
            <KeyRow
              label="Aadhaar"
              sub={
                broker.aadhaar?.linkedToPan ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <Check className="size-3.5" />
                    Linked to PAN
                  </span>
                ) : undefined
              }
            >
              <b>
                {broker.aadhaar ? formatAadhaar(broker.aadhaar.number) : '—'}
              </b>
            </KeyRow>
            <KeyRow label="TDS">{`${broker.tdsPercent}% · ${broker.tdsReason}`}</KeyRow>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel
            title="Bank account"
            aside={
              <button
                type="button"
                className={LINK_BTN}
                onClick={() => setBankOpen(true)}
              >
                {hasBank ? (
                  <>
                    <Pencil className="size-3.5" />
                    Edit
                  </>
                ) : (
                  <>
                    <Plus className="size-4" />
                    Add bank account
                  </>
                )}
              </button>
            }
          >
            {hasBank ? (
              <>
                <KeyRow label="Account name">
                  {broker.bank.accountName ?? broker.contactName}
                </KeyRow>
                {broker.bank.bankName ? (
                  <KeyRow label="Bank">{broker.bank.bankName}</KeyRow>
                ) : null}
                <KeyRow label="Account number">
                  {broker.bank.accountNumber ?? '—'}
                </KeyRow>
                <KeyRow label="IFSC">{broker.bank.ifsc ?? '—'}</KeyRow>
                {broker.bank.upiId ? (
                  <KeyRow label="UPI">{broker.bank.upiId}</KeyRow>
                ) : null}
              </>
            ) : (
              <p className={EMPTY}>No bank details on file.</p>
            )}
          </Panel>

          <Panel
            title="Documents"
            aside={
              <button
                type="button"
                className={LINK_BTN}
                onClick={() => setDocDrawer({ open: true, document: null })}
              >
                <Plus className="size-4" />
                Add document
              </button>
            }
          >
            {broker.documents.length === 0 ? (
              <p className={EMPTY}>No documents on file yet.</p>
            ) : (
              <ul className="-my-1 divide-y divide-border">
                {broker.documents.map((d) => {
                  const validity = documentValidity(d);
                  return (
                    <li key={d.id} className="flex items-start gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold">
                          {BROKER_DOCUMENT_TYPES[d.docType]}
                          {validity ? (
                            <Tag label={validity.label} tone={validity.tone} />
                          ) : null}
                        </div>
                        <div className="mt-0.5 text-[14px]">
                          {documentNumberLabel(d)}
                        </div>
                        {d.note ? (
                          <div className="mt-0.5 text-[13px] text-muted-foreground">
                            {d.note}
                          </div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        aria-label={`Edit ${BROKER_DOCUMENT_TYPES[d.docType]}`}
                        className={ICON_BTN}
                        onClick={() =>
                          setDocDrawer({ open: true, document: d })
                        }
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${BROKER_DOCUMENT_TYPES[d.docType]}`}
                        className={ICON_BTN}
                        onClick={() => setDocToDelete(d)}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <section className="rounded-2xl border border-border bg-card px-6 py-5 shadow-sm">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              Activity
            </h3>
            {broker.activity.map((a) => {
              const line = activityLine(a);
              return (
                <p
                  key={`${a.kind}-${a.id}`}
                  className="mt-3 flex items-start gap-3 text-[14.5px]"
                >
                  <span
                    className={`mt-2 size-2.5 shrink-0 rounded-full ${line.dot}`}
                  />
                  <span className="min-w-0 whitespace-pre-line">
                    {line.text}
                    {a.load ? (
                      <>
                        {' '}
                        {LINKED_KINDS.has(a.kind) ? (
                          <Link
                            href={loadHref(a.load.id)}
                            className="font-semibold text-primary hover:underline"
                          >
                            {a.load.code}
                          </Link>
                        ) : (
                          <b>{a.load.code}</b>
                        )}
                      </>
                    ) : null}
                    <span className="text-muted-foreground">
                      {' '}
                      · {a.byName ? `${a.byName}, ` : ''}
                      {formatDateTime(a.at)}
                    </span>
                  </span>
                </p>
              );
            })}
          </section>
        </div>
      </div>

      <EditBrokerDetailsDrawer
        broker={broker}
        open={editOpen}
        onClose={() => setEditOpen(false)}
      />
      <EditBankAccountDrawer
        broker={broker}
        open={bankOpen}
        onClose={() => setBankOpen(false)}
      />
      <BrokerDocumentDrawer
        brokerId={broker.id}
        document={docDrawer.document}
        existing={broker.documents}
        open={docDrawer.open}
        onClose={() => setDocDrawer((d) => ({ ...d, open: false }))}
      />
      <CommonConfirmDialog
        open={!!docToDelete}
        onOpenChange={(open) => !open && setDocToDelete(null)}
        title="Remove document?"
        description={
          docToDelete
            ? `${BROKER_DOCUMENT_TYPES[docToDelete.docType]} will be removed from ${broker.brokerName}'s documents.`
            : undefined
        }
        confirmLabel="Remove"
        loadingLabel="Removing…"
        loading={deleting}
        variant="destructive"
        onConfirm={confirmDelete}
      />
      <LogNoteDialog
        brokerId={broker.id}
        brokerName={broker.brokerName}
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
      />
    </div>
  );
}
