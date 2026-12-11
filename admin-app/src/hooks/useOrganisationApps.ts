'use client';

import * as React from 'react';

import { DOCUMENT_TYPE_LABELS } from '@/data/organisations-data';
import {
  DAYS_TO_FILTER_PRESET,
  govResultFields,
  PAGE_SIZE,
  QUEUE_TAB_STATUSES,
} from '@/data/verification-queue-data';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  useGetOrganisationsQuery,
  useGetOrganisationsSummaryQuery,
} from '@/store/api/organisationsApi';
import type {
  ApplicationStatus,
  DateRange,
  DeskApplication,
} from '@/types/common';
import type {
  Organisation,
  OrganisationDateFilterPreset,
  OrganisationsSummary,
} from '@/types/organisation';
import type { UseVerificationQueueArgs } from '@/types/components/verification-queue';

// The onboarding statuses returned by the API don't line up 1:1 with the
// verification queue's 4-value model — 'draft' hasn't been actively worked
// yet (closest to 'pending'), 'suspended' blocks platform access (closest
// to 'rejected').
const mapStatus = (status: Organisation['status']): ApplicationStatus => {
  switch (status) {
    case 'active':
      return 'approved';
    case 'partial_pending':
      return 'partial';
    case 'rejected':
    case 'suspended':
      return 'rejected';
    case 'pending':
    case 'draft':
    default:
      return 'pending';
  }
};

const mapPhysicalStatus = (
  status: Organisation['status'],
  journeyStage: Organisation['journeyStage']
): DeskApplication['physical'] => {
  // 'physical_kyc' is the older single-stage name — newer records split it
  // into handover (visit not yet done) and completed (visit done).
  if (
    journeyStage === 'physical_kyc' ||
    journeyStage === 'physical_kyc_handover'
  ) {
    return 'scheduled';
  }
  if (
    journeyStage === 'physical_kyc_completed' ||
    journeyStage === 'final_approval' ||
    journeyStage === 'approved'
  ) {
    return 'done';
  }
  if (status === 'partial_pending') return 'scheduled';
  return 'not_started';
};

export const toDeskApplication = (org: Organisation): DeskApplication => ({
  id: org.id,
  company: org.name,
  city: org.operationalCity || org.city,
  createdAt: org.createdAt,
  approvedAt: org.approvedAt,
  fleet: org.hasOwnFleet,
  gst:
    org.businessDocument?.documentType === 'gst_certificate'
      ? org.businessDocument.documentNumber
      : '—',
  businessId: org.businessDocument
    ? {
        label:
          DOCUMENT_TYPE_LABELS[org.businessDocument.documentType] ??
          org.businessDocument.documentType,
        value: org.businessDocument.documentNumber,
      }
    : undefined,
  ...govResultFields(org.govResult),
  status: mapStatus(org.status),
  referral: org.referralCode?.code ?? '',
  referralOk: org.referralCode ? true : null,
  address: {
    line1: org.addressLine1,
    line2: org.addressLine2,
    city: org.city,
    district: org.district,
    state: org.state,
    pin: org.pinCode,
    source: 'Organisation Onboarding Form',
  },
  assigned: org.onlineKycVerifier?.fullName ?? 'Unassigned',
  assignedId: org.onlineKycVerifierId ?? undefined,
  salesperson:
    org.salesUser?.fullName ?? org.referralCode?.owner?.fullName ?? undefined,
  salesUserId: org.salesUserId ?? org.referralCode?.ownerUserId ?? undefined,
  physical: mapPhysicalStatus(org.status, org.journeyStage),
  fieldAgent: org.physicalKycAgent?.fullName,
  fieldAgentId: org.physicalKycAgentId ?? undefined,
  documents: [],
  trail: [],
});

const dateRangeToParams = (
  range: DateRange
): {
  filter?: OrganisationDateFilterPreset;
  from?: string;
  to?: string;
} => {
  if (range.custom) {
    return { filter: 'custom', from: range.from, to: range.to };
  }
  const filter = DAYS_TO_FILTER_PRESET[range.days];
  return filter ? { filter } : {};
};

export function useOrganisationApps(
  range: DateRange,
  search: string,
  skip = false
) {
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data, isFetching } = useGetOrganisationsQuery(
    {
      page: 1,
      limit: PAGE_SIZE,
      search: debouncedSearch || undefined,
      // Never-submitted sign-ups aren't applications yet — keep them out of every count.
      excludeDrafts: true,
      ...dateRangeToParams(range),
    },
    { skip }
  );

  // Each distinct search/date-range combination is its own RTK Query cache
  // entry, so `data` goes back to undefined the instant the args change —
  // without this, every keystroke would flash the list to empty/loading
  // while the debounced search refetches. Keep showing the last successful
  // page until the new one lands instead (React's documented pattern for
  // adjusting state during render, not a ref, so it plays nice with the
  // compiler).
  const [lastData, setLastData] = React.useState(data);
  if (data && data !== lastData) setLastData(data);
  const resolvedData = data ?? lastData;

  const apps = React.useMemo(
    () => (resolvedData ? resolvedData.items.map(toDeskApplication) : []),
    [resolvedData]
  );

  // Only the very first load (nothing to show yet) should block the screen —
  // subsequent refetches (typing in search, changing the date range) update
  // apps in place once they resolve.
  const isLoading = isFetching && !lastData;

  return { apps, isLoading };
}

/** The verification queue screen: one server-side page for the active tab, plus the
 *  tab/summary-card counts from GET /admin/organizations/summary — so neither is capped at the
 *  PAGE_SIZE rows useOrganisationApps fetches. */
export function useVerificationQueue({
  range,
  search,
  tab,
  page,
  pageSize,
}: UseVerificationQueueArgs) {
  const debouncedSearch = useDebouncedValue(search, 300);
  const filters = {
    search: debouncedSearch || undefined,
    ...dateRangeToParams(range),
  };

  const { data, isFetching } = useGetOrganisationsQuery({
    ...filters,
    page,
    limit: pageSize,
    status: QUEUE_TAB_STATUSES[tab],
    excludeDrafts: true,
  });
  const { data: summaryData } = useGetOrganisationsSummaryQuery(filters);

  // Same keep-last-result pattern as useOrganisationApps, so paging/typing doesn't flash empty.
  const [lastData, setLastData] = React.useState(data);
  if (data && data !== lastData) setLastData(data);
  const resolvedData = data ?? lastData;
  const [lastSummary, setLastSummary] = React.useState(summaryData);
  if (summaryData && summaryData !== lastSummary) setLastSummary(summaryData);
  const summary: OrganisationsSummary | undefined = summaryData ?? lastSummary;

  const apps = React.useMemo(
    () => (resolvedData ? resolvedData.items.map(toDeskApplication) : []),
    [resolvedData]
  );

  return {
    apps,
    total: resolvedData?.total ?? 0,
    summary,
    isLoading: isFetching && !lastData,
  };
}
