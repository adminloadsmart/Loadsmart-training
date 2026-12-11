'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BellRing,
  Clock,
  FileText,
  Gauge,
  Moon,
  Phone,
  Route,
  SignalZero,
} from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonTableSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import { TrackingPlate } from '@/components/tracking/ui/TrackingPlate';
import { TRACKING_CONSOLE_COPY, alertRuleLabel } from '@/data/tracking-console';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { formatTrackingTime } from '@/lib/loadsmart-ops/format';
import { useCloseTrackingAlertMutation } from '@/store/api/loadsmartOpsApi';
import type { TrackingAlert } from '@/types/loadsmart-ops';
import { INPUT_CLASSES } from '@/data/console-ui';

const COLUMNS = [
  { header: 'Alert', width: '17%' },
  { header: 'Load', width: '14%' },
  { header: 'What happened', width: '45%' },
  { header: 'Raised', width: '13%' },
  { header: '', width: '11%' },
];

const RULE_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  DELAY: AlertTriangle,
  HALT: Clock,
  EWAY: FileText,
  CONSENT: Phone,
  INACT: SignalZero,
  NIGHT: Moon,
  DEV: Route,
  OVER: Gauge,
};

/** The alert's red pill with its rule icon ("Halt", "Delayed", "E-way bill expiry"…). */
export function AlertPill({ ruleId }: { ruleId: string }) {
  const Icon = RULE_ICONS[ruleId.split('-')[0]] ?? AlertTriangle;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#FECACA] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#B91C1C]">
      <Icon className="size-3.5" />
      {alertRuleLabel(ruleId)}
    </span>
  );
}

/** Matches an alert against the search box: load, LR, truck, shipper, cities, rule or text. */
export function alertMatches(alert: TrackingAlert, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return [
    alert.load.code,
    alert.load.lrNumber,
    alert.load.vehicleNumber,
    alert.load.shipperName,
    alert.load.fromCity,
    alert.load.toCity,
    alert.title,
    alertRuleLabel(alert.ruleId),
  ].some((value) => value?.toLowerCase().includes(query));
}

/** The Alerts view: one row per open alert on a Loadsmart load (Super Admin: every one; a member:
 *  their own). Clicking a row opens the load; Close asks for a remark in the drawer. */
export function TrackingAlertsTable({
  alerts,
  isLoading,
  isError,
  error,
  search,
  onClearSearch,
}: {
  alerts: TrackingAlert[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  search: string;
  onClearSearch: () => void;
}) {
  const router = useRouter();
  const { team } = useConsoleAccess();
  const everyLoad = team === CONSOLE_TEAMS.superAdmin;
  const [closing, setClosing] = React.useState<TrackingAlert | null>(null);
  const [emptyTitle, emptyText] = search
    ? [
        `No alert matches “${search}”`,
        'Search covers LR, load ID, truck, shipper, city and the alert.',
      ]
    : TRACKING_CONSOLE_COPY.empty.alerts;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] table-fixed border-collapse text-left">
        <colgroup>
          {COLUMNS.map(({ header, width }) => (
            <col key={header || 'actions'} style={{ width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {COLUMNS.map(({ header }) => (
              <th
                key={header || 'actions'}
                scope="col"
                className="bg-muted/30 px-3.5 py-2.5 text-left align-middle text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground shadow-[0_1.5px_0_hsl(var(--border))]"
              >
                {header || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="duration-300 ease-out animate-in fade-in slide-in-from-bottom-1">
          {isLoading ? (
            <CommonTableSkeleton
              columns={COLUMNS.length}
              label="Loading alerts"
            />
          ) : isError ? (
            <tr>
              <td colSpan={COLUMNS.length} className="px-5 py-14 text-center">
                <h3 className="text-[16px] font-semibold">
                  Could not load the alerts
                </h3>
                <p className="mt-1 text-muted-foreground">
                  {getApiErrorMessage(error)}
                </p>
              </td>
            </tr>
          ) : alerts.length ? (
            alerts.map((alert) => {
              const { load } = alert;
              const route = [load.fromCity, load.toCity]
                .filter(Boolean)
                .join(' → ');
              return (
                <tr
                  key={alert.id}
                  role="link"
                  tabIndex={0}
                  aria-label={`Open ${load.lrNumber ?? load.code}`}
                  className="cursor-pointer border-b border-border align-middle outline-none transition-colors last:border-b-0 hover:bg-muted/40 focus-visible:bg-muted/40"
                  onClick={() => router.push(`/tracking/${load.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter')
                      router.push(`/tracking/${load.id}`);
                  }}
                >
                  <td className="px-3.5 py-3.5">
                    <AlertPill ruleId={alert.ruleId} />
                  </td>
                  <td className="px-3.5 py-3.5">
                    <div className="text-[14px] font-bold">
                      {load.lrNumber ?? load.code}
                    </div>
                    {load.vehicleNumber ? (
                      <TrackingPlate number={load.vehicleNumber} small />
                    ) : null}
                  </td>
                  <td className="px-3.5 py-3.5">
                    <div className="text-[14px]">{alert.title}</div>
                    <div className="text-[12.5px] text-muted-foreground">
                      {[
                        load.shipperName,
                        route,
                        // Super Admin sees every owner's alerts: name whose load it is.
                        everyLoad ? load.trackingOwnerName : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </td>
                  <td className="px-3.5 py-3.5 text-[14px] tabular-nums">
                    {formatTrackingTime(alert.openedAt)}
                  </td>
                  <td className="px-3.5 py-3.5 text-right">
                    {load.onDesk ? (
                      <CommonButton
                        label="Close"
                        variant="outline"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          setClosing(alert);
                        }}
                      />
                    ) : (
                      <span className="text-[12px] text-muted-foreground">
                        Past the Tracking desk
                      </span>
                    )}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={COLUMNS.length} className="px-5 py-14 text-center">
                <BellRing className="mx-auto mb-3 size-11 text-border" />
                <h3 className="text-[16px] font-semibold">{emptyTitle}</h3>
                <p className="mx-auto mt-1.5 max-w-[44ch] text-muted-foreground">
                  {emptyText}
                </p>
                {search ? (
                  <CommonButton
                    label="Clear search"
                    variant="outline"
                    className="mt-3.5"
                    onClick={onClearSearch}
                  />
                ) : null}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {closing ? (
        <CloseAlertDrawer alert={closing} onClose={() => setClosing(null)} />
      ) : null}
    </div>
  );
}

/** Close an alert with a remark, in the side drawer: what Tracking did about it. The remark is
 *  written to the load's activity ("Delayed alert closed: …"). */
export function CloseAlertDrawer({
  alert,
  onClose,
}: {
  alert: TrackingAlert;
  onClose: () => void;
}) {
  const [remark, setRemark] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [closeAlert, { isLoading }] = useCloseTrackingAlertMutation();
  const rule = alertRuleLabel(alert.ruleId);
  const reference = alert.load.lrNumber ?? alert.load.code;
  const error =
    submitted && remark.trim().length < 3
      ? 'Say what you did (at least 3 characters).'
      : undefined;

  const handleSave = async () => {
    setSubmitted(true);
    if (remark.trim().length < 3) return;
    try {
      await closeAlert({ alertId: alert.id, remark: remark.trim() }).unwrap();
      toast.success(`${rule} alert closed`, { description: reference });
      onClose();
    } catch (saveError) {
      toast.error('Could not close the alert', {
        description: getApiErrorMessage(saveError),
      });
    }
  };

  return (
    <TrackingDrawer
      open
      onClose={onClose}
      title={`Close the ${rule.toLowerCase()} alert`}
      subtitle={`${reference} · ${alert.title}`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Closing…' : 'Close alert'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <TrackingField
        id="alert-remark"
        label="What did you do?"
        required
        error={error}
      >
        <textarea
          id="alert-remark"
          rows={4}
          maxLength={500}
          value={remark}
          onChange={(event) => setRemark(event.target.value)}
          placeholder="For example: driver stopped for food, moving again by 12:15"
          className={INPUT_CLASSES}
        />
      </TrackingField>
    </TrackingDrawer>
  );
}
