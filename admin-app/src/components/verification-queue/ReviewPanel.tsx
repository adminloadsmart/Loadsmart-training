'use client';

import * as React from 'react';
import { format } from 'date-fns';

import { CommonActionBar } from '@/components/admin/ui/CommonActionBar';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { Pip } from '@/components/admin/ui/Pip';
import { AddedByLoadsmartSection } from '@/components/verification-queue/AddedByLoadsmartSection';
import {
  AddressBlock,
  DenyDrawer,
  DocPreviewDrawer,
  DocSVG,
  DocThumbnail,
  HandoverDrawer,
  MarkInvalidDrawer,
  RejectDrawer,
} from '@/components/verification-queue/QueuePanels';
import { AUTH_ROLES } from '@/data/auth/roles';
import { AssignSalespersonDrawer } from '@/components/shippers/AssignSalespersonDrawer';
import { FIELD_AGENT_TEAM, KYC_REVIEWER_TEAM } from '@/data/employees-data';
import {
  DOC_STATUS_MAP,
  DOCUMENT_TYPE_LABELS,
  ORGANISATION_JOURNEY_STAGE_LABELS,
} from '@/data/organisations-data';
import {
  activeFieldCount,
  activeOpenCount,
  BUSINESS_ID_TYPES,
  describeRegistryCheck,
  govResultFields,
} from '@/data/verification-queue-data';
import { stageOf } from '@/data/online-kyc-desk-data';
import {
  REVIEW_STEP_JOURNEY_KEYS,
  REVIEW_STEPS,
} from '@/data/verification-queue-ui';
import { useUploadOrganisationDocument } from '@/hooks/useUploadOrganisationDocument';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import {
  useApproveOrganisationMutation,
  useApprovePhysicalKycMutation,
  useAssignOnlineVerifierMutation,
  useAssignPhysicalAgentMutation,
  useDenyOrganisationMutation,
  useGetOrganisationQuery,
  useGetStaffQuery,
  useRejectOrganisationMutation,
  useUpdateDocumentVerificationMutation,
  useUpdateOrganisationStatusMutation,
} from '@/store/api/organisationsApi';
import type {
  ApplicationDocument,
  DeskApplication,
  JourneyTimestamps,
} from '@/types/common';
import { REPLACEABLE_DOCUMENT_TYPES } from '@/types/organisation';
import type {
  DocumentType,
  OrganisationDetail,
  UpsertDocumentFileBody,
} from '@/types/organisation';
import type { CommonActionBarAction } from '@/types/components/admin';
import type {
  ReviewDrawerMode,
  ReviewPanelInnerProps,
  ReviewPanelProps,
  ReviewStep,
} from '@/types/components/verification-queue';

// ── Map the real organisation detail into the DeskApplication shape the
// review UI was built around, so the JSX below never has to know it's
// looking at real data instead of the mock.

const mapAppStatus = (
  status: OrganisationDetail['status']
): DeskApplication['status'] => {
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

const mapPhysical = (org: OrganisationDetail): DeskApplication['physical'] => {
  if (org.physicalKycApprovedAt) return 'done';
  if (org.physicalKycAgentId) return 'scheduled';
  return 'not_started';
};

const businessIdOf = (
  org: OrganisationDetail
): DeskApplication['businessId'] => {
  const doc = BUSINESS_ID_TYPES.map((type) =>
    org.documents.find((d) => d.documentType === type)
  ).find((d) => d !== undefined);
  if (!doc) return undefined;
  return {
    label: DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType,
    value: doc.documentNumber ?? '—',
  };
};

const toReviewDocuments = (org: OrganisationDetail): ApplicationDocument[] => {
  // Sorted by upload order (createdAt), fixed regardless of API response order —
  // marking a document valid/invalid only touches verificationStatus/verifiedAt/
  // updatedAt, so this keeps the list from reshuffling after every decision.
  const sortedDocs = [...org.documents].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const documents: ApplicationDocument[] = sortedDocs.map((doc) => ({
    id: doc.id,
    name: DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType,
    status: DOC_STATUS_MAP[doc.verificationStatus],
    note: doc.verifiedAt
      ? `Verified ${format(new Date(doc.verifiedAt), 'd MMM yyyy')}`
      : doc.documentNumber
        ? `Submitted · ${doc.documentNumber}`
        : 'Submitted by the Applicant',
    fileKey: doc.fileKey,
    backFileKey: doc.backFileKey,
    fileKeys: doc.fileKeys,
    documentType: doc.documentType,
    documentNumber: doc.documentNumber,
    registeredName: doc.registeredName,
    registry: doc.registryCheck
      ? {
          ...describeRegistryCheck(doc.registryCheck, doc.documentType),
          legalName: doc.registryCheck.details?.legalName ?? null,
          auto: doc.verifiedBy === 'registry',
        }
      : undefined,
  }));

  // Optional at signup, unlike the other document types — the desk requests it
  // during review if the applicant skipped it, so show a placeholder row.
  const hasShopboardDoc = org.documents.some(
    (doc) => doc.documentType === 'shopboard_premises_photo'
  );
  if (!hasShopboardDoc) {
    documents.push({
      name: 'Shopboard / premises photo',
      status: 'Missing',
      note: 'Skipped at Signup — Desk Requests it During Review',
      documentType: 'shopboard_premises_photo',
    });
  }

  return documents;
};

// Maps the seven fixed review-screen steps directly to journeyStageHistory
// entries by stage name (not the flat *At fields on the org) — 'Physical
// KYC' and 'Back to source' share the physical_kyc_completed entry, and
// 'Final approval'/'Live' share the approved entry, since the backend
// doesn't record those as separate moments. 'physical_kyc' (old, single
// stage) is a fallback for handover on orgs from before the backend split
// it into handover/completed.
const journeyTimestamps = (org: OrganisationDetail): JourneyTimestamps => {
  const stageAt = (
    stage: OrganisationDetail['journeyStageHistory'][number]['stage']
  ) =>
    org.journeyStageHistory.find((entry) => entry.stage === stage)?.createdAt;

  const physicalKycCompleted =
    stageAt('physical_kyc_completed') ?? stageAt('physical_kyc');
  const approved = stageAt('approved');

  return {
    submitted: stageAt('application_submitted'),
    // Falls back to the org's own onlineKycCompletedAt when the history
    // entry hasn't landed yet — keeps the "Online verification completed"
    // gate from getting stuck disabled if journeyStageHistory lags behind
    // the flat field on the same response.
    onlineKyc:
      stageAt('online_kyc_completed') ?? org.onlineKycCompletedAt ?? undefined,
    handover: stageAt('physical_kyc_handover') ?? stageAt('physical_kyc'),
    physicalKyc: physicalKycCompleted,
    backToSource: physicalKycCompleted,
    finalApproval: approved,
    live: approved,
  };
};

const toDeskApplication = (org: OrganisationDetail): DeskApplication => ({
  id: org.id,
  company: org.name,
  companyLegalName: org.companyLegalName,
  customerName: org.orgAdminName,
  customerPhone: org.orgAdminPhone,
  customerEmail: org.orgAdminEmail,
  city: org.operationalCity || org.city,
  fleet: org.hasOwnFleet,
  gst:
    org.documents.find((d) => d.documentType === 'gst_certificate')
      ?.documentNumber ?? '—',
  businessId: businessIdOf(org),
  ...govResultFields(org.govResult),
  status: mapAppStatus(org.status),
  decisionReason: org.decisionReason,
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
  physical: mapPhysical(org),
  fieldAgent: org.physicalKycAgent?.fullName,
  fieldAgentId: org.physicalKycAgentId ?? undefined,
  documents: toReviewDocuments(org),
  trail: org.journeyStageHistory.map((entry) => [
    ORGANISATION_JOURNEY_STAGE_LABELS[entry.stage]?.label ?? entry.stage,
    format(new Date(entry.createdAt), 'd MMM yyyy, h:mm a'),
    ORGANISATION_JOURNEY_STAGE_LABELS[entry.stage]?.tone ?? 'blue',
  ]),
  journey: journeyTimestamps(org),
});

// ── Review progress bar — same visual language as load-console's TrailBar,
// but shows a timestamp (done or active step) instead of only the active
// step's static subtitle. Kept local since the timestamp behavior is
// specific to this screen's real journey data. ───────────────────────────

// Fixed regardless of the journey's overall stage/tone — a completed step is
// always green, the current step is always a white circle with a blue
// border, and an untouched step keeps the plain muted styling below.
const TRAIL_COLORS = {
  done: 'bg-success text-white',
  active: 'border-primary bg-white text-primary',
  connector: 'bg-green-300',
};

// The progress-bar steps a referred shipper skips (no field agent, no field visit).
const PHYSICAL_KYC_JOURNEY_KEYS = new Set<string>([
  'handover',
  'physicalKyc',
  'backToSource',
]);

function ReviewTrailBar({
  steps,
  current,
}: {
  steps: ReviewStep[];
  current: number;
}) {
  return (
    <div
      className="flex items-center overflow-x-auto pb-1 gap-0"
      id="review-legbar"
    >
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={i}>
            <div className="flex items-center gap-2 shrink-0">
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold shrink-0',
                  done
                    ? TRAIL_COLORS.done
                    : active
                      ? `border-2 ${TRAIL_COLORS.active}`
                      : 'border-2 border-muted text-muted-foreground/70'
                )}
              >
                {done ? '✓' : i + 1}
              </div>
              <div className="leading-tight">
                <div
                  className={cn(
                    'whitespace-nowrap text-[12.5px] font-bold leading-tight',
                    done || active
                      ? 'text-foreground'
                      : 'text-muted-foreground/80'
                  )}
                >
                  {s.label}
                </div>
                {s.timestamp ? (
                  <div className="mt-0.5 whitespace-nowrap text-[11px] font-semibold leading-tight text-muted-foreground">
                    {format(new Date(s.timestamp), 'd MMM, h:mm a')}
                  </div>
                ) : active && s.subtitle ? (
                  <div className="mt-0.5 whitespace-nowrap text-[11px] font-semibold leading-tight text-primary">
                    {s.subtitle}
                  </div>
                ) : null}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  'mx-2 h-[3px] w-6 shrink-0 rounded-full',
                  i < current ? TRAIL_COLORS.connector : 'bg-border'
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Outer shell: null-check before the inner component ────────────────────

export function ReviewPanel({
  appId,
  apps,
  onBack,
  onToast,
  onNotify,
  role,
}: ReviewPanelProps) {
  const {
    data: orgDetail,
    isLoading,
    isError,
  } = useGetOrganisationQuery(appId, { skip: !appId });

  return (
    <CommonLoadingState isLoading={isLoading} label="Loading Application…">
      {isError || !orgDetail ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <b className="text-sm text-foreground">Application Not Found</b>
        </div>
      ) : (
        <VReviewInner
          app={toDeskApplication(orgDetail)}
          apps={apps}
          onBack={onBack}
          onToast={onToast}
          onNotify={onNotify}
          role={role}
        />
      )}
    </CommonLoadingState>
  );
}

// ── Inner shell: receives guaranteed-non-null app ─────────────────────────

function VReviewInner({
  app,
  apps,
  onBack,
  onToast,
  onNotify,
  role,
}: ReviewPanelInnerProps) {
  const [drawerMode, setReviewDrawerMode] =
    React.useState<ReviewDrawerMode>(null);

  // `apps` comes from a separate, date-range-limited list fetch (see
  // VerificationReview) — the org currently being reviewed can fall outside
  // that window (e.g. an older application opened directly by link), which
  // otherwise makes the workload badges below undercount by leaving out this
  // very application. Union it in so it's always represented.
  const appsForWorkload = apps.some((a) => a.id === app.id)
    ? apps
    : [...apps, app];

  // online_kyc_desk IS the source verifier and offline_kyc_desk IS the field
  // agent — each sees the other role's assignment slot, not their own, and
  // offline_kyc_desk never judges documents or makes the approve/reject call
  // (they visit, file the report, and hand it back).
  const isPlatformAdmin = role === AUTH_ROLES.platformAdmin;
  const isOnlineKycDesk = role === AUTH_ROLES.onlineKycDesk;
  const isOfflineKycDesk = role === AUTH_ROLES.offlineKycDesk;

  const showSourceVerifierBlock = !isOnlineKycDesk;
  const canEditSourceVerifier = isPlatformAdmin;
  // A shipper who signed up with a referral code skips physical KYC — no field agent, no visit
  // (backend AdminService skipsPhysicalKyc).
  const skipsPhysical = !!app.referral;
  const showFieldAgentBlock = !isOfflineKycDesk && !skipsPhysical;
  // online_kyc_desk reassigns via the "Reassign" picker/drawer, not an
  // inline select — an unpicked <select> falls back to its first option,
  // which made it look like the wrong agent was allocated.
  const canEditFieldAgent = isPlatformAdmin;
  const canOperateDocuments = !isOfflineKycDesk;
  const canDecide = !isOfflineKycDesk;
  const canMarkFieldVisitDone = isPlatformAdmin || isOfflineKycDesk;
  // Once the application is approved/rejected, both roles are locked — same
  // terminal-state gate the document verification section already applies.
  const isDecided = app.status === 'approved' || app.status === 'rejected';
  // Admin upload/replace on the shipper's behalf — same gate used both here
  // (main doc row, invalid docs only) and in the doc preview drawer (any
  // status, since that's the more general "attach a file" affordance).
  const allowUpload = !isDecided;

  const assignmentCaption = isDecided
    ? 'Application Decided — Assignment is Locked'
    : isPlatformAdmin
      ? 'Owner Can Reassign Anyone, on Demand'
      : isOnlineKycDesk
        ? 'You Can Hand this Off to Any Field Agent'
        : "You're the Field Agent on this One — Reassignment is Super Admin";

  const [assignOnlineVerifier] = useAssignOnlineVerifierMutation();
  const [assignPhysicalAgent] = useAssignPhysicalAgentMutation();
  const [updateDocumentVerification] = useUpdateDocumentVerificationMutation();
  const [approvePhysicalKyc] = useApprovePhysicalKycMutation();
  const [approveOrganisation] = useApproveOrganisationMutation();
  const [rejectOrganisation] = useRejectOrganisationMutation();
  const [denyOrganisation] = useDenyOrganisationMutation();
  const [updateOrganisationStatus] = useUpdateOrganisationStatusMutation();
  const { upload: uploadDocumentFile, isUploading: isUploadingDocument } =
    useUploadOrganisationDocument();

  const { data: onlineStaffData } = useGetStaffQuery({
    team: KYC_REVIEWER_TEAM,
    limit: 100,
  });
  const { data: fieldStaffData } = useGetStaffQuery({
    team: FIELD_AGENT_TEAM,
    limit: 100,
  });
  const deskStaff = onlineStaffData?.items ?? [];
  const fieldStaff = fieldStaffData?.items ?? [];

  const docsDone = app.documents.every((d) => d.status === 'Valid');
  // Backend now flips online_kyc_completed automatically once every document
  // is valid, so this and docsDone agree by construction — no explicit desk
  // confirmation step needed on the frontend any more. Backed by the same
  // journeyStageHistory entry the trail bar's "Online KYC" step timestamp
  // comes from.
  const onlineKycDone = !!app.journey?.onlineKyc;
  const physDone = skipsPhysical || app.physical === 'done';
  // Nobody gets platform access without a KYC verifier and a salesperson (the backend refuses it
  // too) — the Approve buttons stay off until both are assigned.
  const hasVerifier = Boolean(app.assignedId);
  const hasSalesperson = Boolean(app.salesUserId);
  const missingAssignees = [
    hasVerifier ? null : 'a KYC verifier',
    hasSalesperson ? null : 'a salesperson',
  ].filter((item): item is string => Boolean(item));
  const [salespersonOpen, setSalespersonOpen] = React.useState(false);
  const canApprove =
    docsDone &&
    physDone &&
    missingAssignees.length === 0 &&
    app.referralOk !== false &&
    app.status !== 'approved' &&
    app.status !== 'rejected';

  const stage = stageOf(app);
  // A referred shipper's bar has no Handover / Physical KYC / Back to Source steps:
  // Submitted → Online KYC → Final Approval → Live.
  const currentStepIndex = skipsPhysical
    ? app.status === 'approved'
      ? 4
      : app.status === 'rejected' || !onlineKycDone
        ? 1
        : 2
    : app.status === 'approved'
      ? 7
      : app.status === 'rejected'
        ? 1
        : stage === 'final'
          ? 4
          : stage === 'physical'
            ? 3
            : onlineKycDone
              ? 2
              : 1;

  const reviewSteps: ReviewStep[] = REVIEW_STEPS.map((step, i) => ({
    ...step,
    timestamp: app.journey?.[REVIEW_STEP_JOURNEY_KEYS[i]!],
  })).filter(
    (_, i) =>
      !skipsPhysical ||
      !PHYSICAL_KYC_JOURNEY_KEYS.has(REVIEW_STEP_JOURNEY_KEYS[i]!)
  );

  // ── Action bar config ──────────────────────────────────────────────────
  let actionBarTitle: string;
  let actionBarBody: string;
  let actionBarTone: 'wait' | 'done';
  const actionBarActions: CommonActionBarAction[] = [];

  if (app.status === 'approved') {
    actionBarTitle = 'This Application is Approved';
    actionBarBody = 'The Organisation has Platform Access.';
    actionBarTone = 'done';
    actionBarActions.push({
      label: 'Back to Queue',
      onClick: onBack,
      variant: 'outline',
    });
  } else if (app.status === 'rejected') {
    actionBarTitle = 'Rejected — Waiting on the Applicant';
    actionBarBody = 'They Must Correct the Flagged Items and Resubmit.';
    actionBarTone = 'wait';
    actionBarActions.push({
      label: 'Back to Queue',
      onClick: onBack,
      variant: 'outline',
    });
  } else if (app.physical === 'scheduled') {
    actionBarTitle = 'With the Field Agent';
    actionBarBody = `${app.fieldAgent ?? 'A Field Agent'} is doing the premises visit. It returns to ${app.assigned} for final approval.`;
    actionBarTone = 'wait';
    actionBarActions.push({
      label: 'Reassign Agent',
      onClick: () => setReviewDrawerMode({ type: 'handover' }),
      variant: 'outline',
    });
  } else if (app.physical === 'done' || (skipsPhysical && onlineKycDone)) {
    if (canDecide) {
      actionBarTitle = 'Give the Final Approval';
      actionBarBody = missingAssignees.length
        ? `Assign ${missingAssignees.join(' and ')} before approving.`
        : skipsPhysical
          ? `Referred shipper — no field visit needed. As source verifier, ${app.assigned} closes this out. Salesperson: ${app.salesperson}.`
          : `Field report is in. As source verifier, ${app.assigned} closes this out. Salesperson: ${app.salesperson}.`;
      actionBarTone = missingAssignees.length ? 'wait' : 'done';
      if (!hasSalesperson && isPlatformAdmin) {
        actionBarActions.push({
          label: 'Assign Salesperson',
          onClick: () => setSalespersonOpen(true),
          variant: 'outline',
        });
      }
      actionBarActions.push({
        label: 'Approve — Grant Access',
        onClick: handleApprove,
        disabled: missingAssignees.length > 0,
      });
      actionBarActions.push({
        label: 'Reject',
        onClick: () => setReviewDrawerMode({ type: 'reject' }),
        variant: 'destructive',
      });
    } else {
      actionBarTitle = 'Field Visit Complete — With the Source Verifier';
      actionBarBody = `Report filed. ${app.assigned} gives the final approval.`;
      actionBarTone = 'wait';
    }
  } else {
    actionBarTitle = !docsDone
      ? 'Judge the Documents'
      : !onlineKycDone
        ? 'Confirm Online Verification'
        : 'Hand Over for the Premises Visit';
    actionBarBody = !docsDone
      ? 'Mark Each Document Valid or Invalid, with a Reason.'
      : !onlineKycDone
        ? `All Documents Are Valid — Confirm Online Verification in the Document Verification Card to Unlock ${skipsPhysical ? 'Final Approval' : 'Handover'}.`
        : 'Every Document is Checked. Pick the Field Agent Who Visits.';
    actionBarTone = onlineKycDone ? 'done' : 'wait';
    if (!skipsPhysical) {
      actionBarActions.push({
        label: 'Hand Over to Physical KYC',
        onClick: () => setReviewDrawerMode({ type: 'handover' }),
        variant: onlineKycDone ? 'default' : 'outline',
        disabled: !onlineKycDone,
      });
    }
  }

  // ── Approve ────────────────────────────────────────────────────────────
  async function handleApprove() {
    if (missingAssignees.length) {
      onToast(`Assign ${missingAssignees.join(' and ')} before approving`);
      return;
    }
    if (!docsDone) {
      onToast('Every document must be marked valid first');
      return;
    }
    if (!physDone) {
      onToast('The premises visit must be completed first');
      return;
    }
    try {
      await approveOrganisation({ organizationId: app.id }).unwrap();
      onNotify(
        `Approved — ${app.company}: Platform access granted by ${app.assigned}`
      );
      onToast(`${app.company} approved — access granted`);
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  // ── Doc actions ────────────────────────────────────────────────────────
  async function markDoc(
    idx: number,
    status: ApplicationDocument['status'],
    reason?: string
  ) {
    const doc = app.documents[idx];
    if (!doc?.id) {
      onToast(`${doc?.name ?? 'This document'} can't be marked yet`);
      return;
    }
    try {
      await updateDocumentVerification({
        organizationId: app.id,
        documentId: doc.id,
        verificationStatus: status === 'Valid' ? 'verified' : 'invalid',
        ...(reason ? { reason } : {}),
      }).unwrap();
      onToast(`${doc.name} — ${status}`);
      setReviewDrawerMode(null);
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  // ── Upload/replace a document on the shipper's behalf ─────────────────
  // Common case: the shipper sent the file via WhatsApp/manually instead of
  // through the portal. Always an upsert-by-documentType call (see
  // useUploadOrganisationDocument) — whether the slot already has a file
  // or not (only ever empty for the shopboard/premises photo — see
  // toReviewDocuments' "Missing" placeholder). Replacing resets the doc's
  // verificationStatus to pending server-side; the Organisation cache
  // invalidation this mutation triggers picks that up on refetch.
  async function handleUploadDocumentFile(
    idx: number,
    file: File,
    side: 'front' | 'back'
  ) {
    const doc = app.documents[idx];
    const documentType = doc?.documentType;
    if (
      !doc ||
      !documentType ||
      !REPLACEABLE_DOCUMENT_TYPES.includes(documentType as DocumentType)
    ) {
      onToast("This document type can't be replaced here");
      return;
    }
    const hadFile = side === 'back' ? !!doc.backFileKey : !!doc.fileKey;
    try {
      await uploadDocumentFile({
        file,
        organizationId: app.id,
        documentType: documentType as UpsertDocumentFileBody['documentType'],
        side,
        existingFileKey: doc.fileKey,
        existingBackFileKey: doc.backFileKey,
      });
      onToast(
        `${doc.name} — file ${hadFile ? 'replaced' : 'uploaded'}, status reset to Pending for re-review`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : getApiErrorMessage(err));
    }
  }

  // ── Handover ───────────────────────────────────────────────────────────
  async function doHandover(agentId: string, note: string) {
    void note;
    const isRe = app.physical === 'scheduled';
    try {
      await assignPhysicalAgent({
        organizationId: app.id,
        userId: agentId,
      }).unwrap();
      const agentName =
        fieldStaff.find((s) => s.id === agentId)?.fullName ?? 'the field agent';
      onToast(
        isRe
          ? `Reassigned to ${agentName} — returns to ${app.assigned} for final approval`
          : `Handed over to ${agentName} for the physical KYC visit — returns to ${app.assigned} for final approval`
      );
      setReviewDrawerMode(null);
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  // ── Reject ─────────────────────────────────────────────────────────────
  async function doReject(reason: string, note: string) {
    try {
      await rejectOrganisation({
        organizationId: app.id,
        reason: note ? `${reason} · ${note}` : reason,
      }).unwrap();
      onNotify(`Rejected — ${app.company}: ${reason}`);
      onToast('Rejection sent with the reason');
      setReviewDrawerMode(null);
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  // ── Field visit done ───────────────────────────────────────────────────
  async function markFieldDone() {
    try {
      await approvePhysicalKyc({ organizationId: app.id }).unwrap();
      onToast(
        `Field visit marked complete — back with ${app.assigned} for final approval`
      );
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  // Admin-only shortcut from "not started" — skips the handover/assignment
  // step entirely. Gated on onlineKycDone the same as the handover button
  // (see the disabled prop where this is wired up), so online verification
  // is always confirmed before this fires.
  async function markFieldDoneDirectly() {
    try {
      await approvePhysicalKyc({ organizationId: app.id }).unwrap();
      onToast(
        `Field visit marked complete — back with ${app.assigned} for final approval`
      );
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  // ── Deny ───────────────────────────────────────────────────────────────
  async function doDeny(reason: string) {
    if (!reason.trim()) {
      onToast('A reason is mandatory');
      return;
    }
    try {
      await denyOrganisation({ organizationId: app.id, reason }).unwrap();
      onToast('Access denied — account stopped');
      setReviewDrawerMode(null);
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  async function reassignSrc(userId: string) {
    try {
      await assignOnlineVerifier({ organizationId: app.id, userId }).unwrap();
      const name = deskStaff.find((s) => s.id === userId)?.fullName ?? userId;
      onToast(`${name} now owns this application end-to-end`);
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  async function reassignField(userId: string) {
    try {
      await assignPhysicalAgent({ organizationId: app.id, userId }).unwrap();
      const name = fieldStaff.find((s) => s.id === userId)?.fullName ?? userId;
      onToast(`Field visit now with ${name}`);
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  async function handleReUpload() {
    try {
      await updateOrganisationStatus({
        organizationId: app.id,
        status: 'pending',
        reason: 'Applicant resubmitted documents — reopened for re-review',
      }).unwrap();
      onToast('Application reopened — awaiting re-review');
    } catch (err) {
      onToast(getApiErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Action bar */}
      <CommonActionBar
        title={actionBarTitle}
        body={actionBarBody}
        tone={actionBarTone}
        actions={actionBarActions}
      />

      {/* Step progress bar */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card px-4 py-4 shadow-sm">
        <ReviewTrailBar steps={reviewSteps} current={currentStepIndex} />
      </div>

      {/* Assignment card */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-poppins text-[14px] font-bold leading-5 sm:text-[15px]">
            Role-Wise Assignment
          </h3>
          <span className="text-[11.5px] text-muted-foreground">
            {assignmentCaption}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {showSourceVerifierBlock ? (
            <div className={showFieldAgentBlock ? undefined : 'sm:col-span-2'}>
              <label className="mb-1 block text-[12px] font-semibold text-foreground">
                Online KYC — Source Verifier
              </label>
              {canEditSourceVerifier && !isDecided ? (
                <>
                  <select
                    value={app.assignedId ?? ''}
                    onChange={(e) => reassignSrc(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="" disabled>
                      Select Desk Staff...
                    </option>
                    {deskStaff.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.fullName} — {e.coverage} (
                        {activeOpenCount(appsForWorkload, e.id)} open)
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Final Approval Moves with Them — It Always Belongs to the
                    Source Verifier.
                  </p>
                </>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="h-2 w-2 rounded-full bg-teal-500 shrink-0" />
                  <span className="text-[13px] font-semibold leading-5">
                    {app.assigned}
                  </span>
                  <span className="ml-auto text-[11.5px] text-muted-foreground">
                    {activeOpenCount(appsForWorkload, app.assignedId ?? '')}{' '}
                    open
                  </span>
                </div>
              )}
            </div>
          ) : null}
          {showFieldAgentBlock ? (
            <div
              className={showSourceVerifierBlock ? undefined : 'sm:col-span-2'}
            >
              <label className="mb-1 block text-[12px] font-semibold text-foreground">
                Physical KYC — Field Agent
              </label>
              {app.physical === 'not_started' ? (
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="h-2 w-2 rounded-full bg-muted-foreground shrink-0" />
                  <span className="text-[12.5px] text-muted-foreground">
                    Picked from the Dropdown at Handover — After Documents Pass.
                  </span>
                </div>
              ) : canEditFieldAgent && !isDecided ? (
                <select
                  value={app.fieldAgentId ?? ''}
                  onChange={(e) => reassignField(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="" disabled>
                    Select Desk Staff...
                  </option>
                  {fieldStaff.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.fullName} — {e.coverage} (
                      {activeFieldCount(appsForWorkload, e.id)} visits open)
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="h-2 w-2 rounded-full bg-orange-500 shrink-0" />
                  <span className="text-[13px] font-semibold">
                    {app.fieldAgent ?? '—'}
                  </span>
                  {app.fieldAgentId && (
                    <span className="text-[11.5px] text-muted-foreground">
                      {activeFieldCount(appsForWorkload, app.fieldAgentId)} open
                    </span>
                  )}
                  {!isDecided && (
                    <button
                      type="button"
                      onClick={() => setReviewDrawerMode({ type: 'handover' })}
                      className="ml-auto text-[12px] font-bold text-primary"
                    >
                      Reassign
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <AddedByLoadsmartSection />

      {/* 2-col grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
        {/* Left col */}
        <div className="flex flex-col gap-4">
          {/* Company card */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-poppins text-[15px] font-bold">
                {app.company}
              </h3>
              <Pip
                label={
                  app.status === 'pending'
                    ? 'Pending'
                    : app.status === 'partial'
                      ? 'Partial'
                      : app.status === 'approved'
                        ? 'Approved'
                        : 'Rejected'
                }
                tone={
                  app.status === 'pending'
                    ? 'amber'
                    : app.status === 'partial'
                      ? 'orange'
                      : app.status === 'approved'
                        ? 'green'
                        : 'red'
                }
                highContrast
              />
            </div>
            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              <span className="font-semibold text-foreground">Name</span>
              <span>{app.customerName || '—'}</span>
              <span className="font-semibold text-foreground">Phone</span>
              <span className="flex items-center gap-1">
                {app.customerPhone || '—'}
                {app.customerPhone && (
                  <CommonCopyButton value={app.customerPhone} label="Phone" />
                )}
              </span>
              <span className="font-semibold text-foreground">Email</span>
              <span className="flex items-center gap-1 break-all">
                {app.customerEmail || '—'}
                {app.customerEmail && (
                  <CommonCopyButton value={app.customerEmail} label="Email" />
                )}
              </span>
              <span className="font-semibold text-foreground">City</span>
              <span>{app.city}</span>
              <span className="font-semibold text-foreground">Own Fleet</span>
              <span>
                {app.fleet === true ? 'Yes' : app.fleet === false ? 'No' : '—'}
              </span>
              <span className="font-semibold text-foreground">
                {app.businessId?.label ?? 'GSTIN'}
              </span>
              <span className="flex items-center gap-1">
                {app.businessId?.value ?? app.gst}
                {(app.businessId?.value ?? app.gst) !== '—' && (
                  <CommonCopyButton
                    value={app.businessId?.value ?? app.gst}
                    label={app.businessId?.label ?? 'GSTIN'}
                  />
                )}
              </span>
              <AddressBlock address={app.address} label="Operational Address" />
            </div>
            {/* Avatar */}
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground shrink-0">
                {app.assigned
                  .split(' ')
                  .map((w) => w[0])
                  .join('')}
              </div>
              <div>
                <div className="text-[13px] font-semibold">{app.assigned}</div>
                <div className="text-[11px] text-muted-foreground">
                  Verification Team · Auto-Assigned
                </div>
              </div>
            </div>
            {/* Referral */}
            <div
              className={`mt-4 flex items-start gap-2 rounded-xl border px-3 py-3 ${app.referralOk === true ? 'border-green-300 bg-green-100 text-green-800' : app.referralOk === false ? 'border-red-300 bg-red-100 text-red-800' : 'border-amber-300 bg-amber-100 text-amber-900'}`}
            >
              <span
                className={`mt-1 h-2 w-2 rounded-full shrink-0 ${app.referralOk === true ? 'bg-success' : app.referralOk === false ? 'bg-error' : 'bg-warning'}`}
              />
              <div>
                <div className="text-[13px] font-semibold">
                  Referral code: {app.referral || 'none'}
                </div>
                <div
                  className={`text-[11.5px] ${app.referralOk === false ? 'font-bold text-red-800' : ''}`}
                >
                  {app.referralOk === true
                    ? 'Matches the Referral Master'
                    : app.referralOk === false
                      ? 'MISMATCH — Not in the Referral Master'
                      : 'Absent — Lead May Be Allotted to the Offline Verification Team'}
                </div>
              </div>
            </div>
          </div>

          {/* Decision card */}
          {canDecide ? (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h3 className="mb-3 font-poppins text-[15px] font-bold">
                Decision
              </h3>
              {app.status === 'approved' ? (
                <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2.5">
                  <span className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                  <span className="text-[12.5px] font-semibold">
                    Approved — Organisation Status Approved, Platform Access
                    granted.
                  </span>
                </div>
              ) : app.status === 'rejected' ? (
                <>
                  <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                    <span className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
                    <span className="text-[12.5px]">
                      <b>Rejected.</b>{' '}
                      {app.decisionReason
                        ? `"${app.decisionReason}"`
                        : 'No Reason was Recorded for this Rejection.'}
                    </span>
                  </div>
                  {isPlatformAdmin ? (
                    <button
                      type="button"
                      onClick={handleReUpload}
                      className="mt-3 w-full rounded-lg border border-border px-4 py-2.5 text-[13px] font-semibold hover:bg-muted transition-colors"
                    >
                      Applicant has Re-Submitted Documents
                    </button>
                  ) : (
                    <p className="mt-3 text-[11px] text-muted-foreground">
                      Only a Super Admin Can Reopen a Rejected Application for
                      re-review.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!canApprove}
                    onClick={handleApprove}
                    className="w-full rounded-lg bg-green-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-green-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Approve — Grant Platform Access
                  </button>
                  {!canApprove && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Unlocks when: documents {docsDone ? '✓' : '✗'}
                      {` · KYC verifier ${hasVerifier ? '✓' : '✗'}`}
                      {` · salesperson ${hasSalesperson ? '✓' : '✗'}`}
                      {skipsPhysical
                        ? ''
                        : ` · physical KYC ${physDone ? '✓' : '✗'}`}
                      {app.referralOk === false
                        ? ' · Referral Mismatch Must Clear via Physical KYC ✗'
                        : ''}
                    </p>
                  )}
                  <div className="mt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setReviewDrawerMode({ type: 'deny' })}
                      className="flex-1 rounded-lg border border-border px-3 py-2 text-[12.5px] font-semibold hover:bg-muted transition-colors"
                    >
                      Deny Platform Access
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Denial stops an account (reason mandatory) — distinct from
                    rejection.
                  </p>
                </>
              )}
            </div>
          ) : null}
        </div>

        {/* Right col */}
        <div className="flex flex-col gap-4">
          {/* Document verification */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-poppins text-[14px] font-bold leading-5 sm:text-[15px]">
                Document Verification — Each Judged Individually
              </h3>
              <Pip
                label={
                  docsDone
                    ? 'All Valid'
                    : `${app.documents.filter((d) => d.status === 'Valid').length}/${app.documents.length} valid`
                }
                tone={docsDone ? 'green' : 'amber'}
                highContrast
              />
            </div>
            {/* Doc lines */}
            {app.documents.map((doc, i) => {
              const locked =
                app.status === 'approved' ||
                app.status === 'rejected' ||
                !canOperateDocuments;
              return (
                <div
                  key={i}
                  className="flex flex-wrap items-center gap-3 border-b border-border py-3 last:border-0"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${doc.status === 'Valid' ? 'bg-green-500' : doc.status === 'Invalid' ? 'bg-red-500' : doc.status === 'Missing' ? 'bg-muted-foreground' : 'bg-amber-500'}`}
                  />
                  {doc.status === 'Missing' ? (
                    <span className="shrink-0 opacity-35 grayscale">
                      <DocSVG name={doc.name} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setReviewDrawerMode({ type: 'docPreview', idx: i })
                      }
                      title="Open Uploaded File"
                      className="shrink-0"
                    >
                      <DocThumbnail
                        name={doc.name}
                        fileKey={doc.fileKeys?.[0] ?? doc.fileKey}
                      />
                    </button>
                  )}
                  <div className="min-w-[180px] flex-1">
                    <div className="text-[13px] font-semibold">{doc.name}</div>
                    {doc.registry ? (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] leading-5">
                        <Pip
                          label={doc.registry.label}
                          tone={doc.registry.tone}
                          className="px-2.5 py-1 text-[11px]"
                        />
                        {doc.registry.auto ? (
                          <Pip
                            label="Auto-Verified"
                            tone="blue"
                            dot={false}
                            className="px-2.5 py-1 text-[11px]"
                          />
                        ) : null}
                        {doc.registry.legalName ? (
                          <span className="text-muted-foreground">
                            Registry Name: {doc.registry.legalName}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="text-[11px] leading-5 text-muted-foreground">
                      {doc.note}
                      {doc.status !== 'Missing' && (
                        <>
                          {' '}
                          ·{' '}
                          <button
                            type="button"
                            onClick={() =>
                              setReviewDrawerMode({
                                type: 'docPreview',
                                idx: i,
                              })
                            }
                            className="font-bold text-primary"
                          >
                            View Upload →
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="ml-auto shrink-0">
                    {locked ? (
                      <Pip
                        label={doc.status}
                        tone={
                          doc.status === 'Valid'
                            ? 'green'
                            : doc.status === 'Invalid'
                              ? 'red'
                              : 'amber'
                        }
                        highContrast
                      />
                    ) : doc.status === 'Missing' ? (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewDrawerMode({ type: 'docPreview', idx: i })
                        }
                        className="rounded-md border border-border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-muted"
                      >
                        View Upload →
                      </button>
                    ) : doc.status === 'Pending' ? (
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => markDoc(i, 'Valid')}
                          className="rounded-md bg-green-600 px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-green-700"
                        >
                          Valid
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewDrawerMode({ type: 'markInvalid', idx: i })
                          }
                          className="rounded-md border border-red-200 px-2.5 py-1.5 text-[11.5px] font-semibold text-red-700 transition-colors hover:border-red-600"
                        >
                          Invalid
                        </button>
                      </div>
                    ) : doc.status === 'Invalid' ? (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Pip label={doc.status} tone="red" highContrast />
                        {allowUpload &&
                          REPLACEABLE_DOCUMENT_TYPES.includes(
                            doc.documentType as DocumentType
                          ) && (
                            <>
                              <input
                                type="file"
                                id={`replace-doc-${i}`}
                                accept="image/*,application/pdf"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  if (file)
                                    handleUploadDocumentFile(i, file, 'front');
                                }}
                              />
                              <label
                                htmlFor={`replace-doc-${i}`}
                                className={cn(
                                  'inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-muted',
                                  isUploadingDocument &&
                                    'pointer-events-none opacity-50'
                                )}
                              >
                                {isUploadingDocument && (
                                  <CommonLoader
                                    className="size-3 border-current/30 border-t-current"
                                    label="Uploading"
                                  />
                                )}
                                Replace File →
                              </label>
                            </>
                          )}
                      </div>
                    ) : (
                      <Pip
                        label={doc.status}
                        tone={doc.status === 'Valid' ? 'green' : 'red'}
                        highContrast
                      />
                    )}
                  </div>
                </div>
              );
            })}
            {canOperateDocuments && !isDecided && (
              <div className="mt-3 border-t border-border pt-3">
                {onlineKycDone ? (
                  <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2.5">
                    <span className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                    <span className="text-[12.5px] font-semibold">
                      Online Verification Completed
                    </span>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Unlocks Once Every Document Above is Marked Valid.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Physical KYC card */}
          {skipsPhysical ? (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-poppins text-[15px] font-bold">
                  Physical KYC
                </h3>
                <Pip label="Not Needed" tone="muted" highContrast />
              </div>
              <p className="text-[12.5px]">
                This Shipper Signed Up With a Referral Code, so There is No
                Field Agent or Field Visit. {app.assigned} Gives the Final
                Approval Once Online KYC is Done.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-poppins text-[15px] font-bold">
                  Physical KYC
                </h3>
                <Pip
                  label={
                    physDone
                      ? 'Completed'
                      : app.physical === 'scheduled'
                        ? 'Visit Scheduled'
                        : 'Not Started'
                  }
                  tone={
                    physDone
                      ? 'green'
                      : app.physical === 'scheduled'
                        ? 'orange'
                        : 'muted'
                  }
                  highContrast
                />
              </div>
              {physDone ? (
                <p className="text-[12.5px]">
                  Field Visit Complete · Report on the Trail · Returned to{' '}
                  <b>{app.assigned}</b> for final approval. Referral codes
                  captured on-site count.
                </p>
              ) : app.physical === 'scheduled' ? (
                <>
                  <p className="text-[12.5px]">
                    <b>{app.fieldAgent}</b>
                    {fieldStaff.find((e) => e.fullName === app.fieldAgent)
                      ?.coverage
                      ? ' · ' +
                        fieldStaff.find((e) => e.fullName === app.fieldAgent)!
                          .coverage
                      : ''}
                    . It Returns to <b>{app.assigned}</b> for Final Approval.{' '}
                    <button
                      type="button"
                      onClick={() => setReviewDrawerMode({ type: 'handover' })}
                      className="font-bold text-primary"
                    >
                      Reassign Agent
                    </button>
                  </p>
                  {canMarkFieldVisitDone ? (
                    <button
                      type="button"
                      onClick={markFieldDone}
                      className="mt-3 rounded-lg bg-green-600 px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-green-700 transition-colors"
                    >
                      Field Visit Done → Return to Source Verifier
                    </button>
                  ) : (
                    <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-orange-500" />
                      <span className="text-[12.5px] font-medium">
                        Handed Over to Physical KYC — Waiting on{' '}
                        {app.fieldAgent ?? 'the field agent'}&apos;s report.
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="text-[12.5px] text-muted-foreground">
                    Unlocks After Online Verification is Confirmed Complete in
                    the Document Verification Card. Mandatory Before Approval
                    {app.referralOk === false
                      ? ' — And Required Because of the Referral Mismatch'
                      : ''}
                    .
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={!onlineKycDone}
                      onClick={() => setReviewDrawerMode({ type: 'handover' })}
                      className="rounded-lg bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Hand Over to Physical KYC →
                    </button>
                    {isPlatformAdmin ? (
                      <button
                        type="button"
                        disabled={!onlineKycDone}
                        onClick={markFieldDoneDirectly}
                        className="rounded-lg border border-green-600 px-4 py-2 text-[12.5px] font-semibold text-green-700 transition-colors hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Field Visit Already Done →
                      </button>
                    ) : null}
                  </div>
                  {isPlatformAdmin && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Super Admin Can Skip the Handover Step and Mark the Visit
                      Done Directly.
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Drawers */}
      <DocPreviewDrawer
        open={drawerMode?.type === 'docPreview'}
        app={app}
        docIndex={drawerMode?.type === 'docPreview' ? drawerMode.idx : 0}
        onClose={() => setReviewDrawerMode(null)}
        onMarkValid={() =>
          markDoc(
            drawerMode?.type === 'docPreview' ? drawerMode.idx : 0,
            'Valid'
          )
        }
        onMarkInvalid={() =>
          setReviewDrawerMode({
            type: 'markInvalid',
            idx: drawerMode?.type === 'docPreview' ? drawerMode.idx : 0,
          })
        }
        readOnly={!canOperateDocuments}
        allowUpload={allowUpload}
        onUploadFile={(file, side) =>
          handleUploadDocumentFile(
            drawerMode?.type === 'docPreview' ? drawerMode.idx : 0,
            file,
            side
          )
        }
        isUploading={isUploadingDocument}
      />
      <MarkInvalidDrawer
        open={drawerMode?.type === 'markInvalid'}
        doc={
          drawerMode?.type === 'markInvalid'
            ? (app.documents[drawerMode.idx] ?? null)
            : null
        }
        onClose={() => setReviewDrawerMode(null)}
        onConfirm={(reason) => {
          if (drawerMode?.type === 'markInvalid')
            markDoc(drawerMode.idx, 'Invalid', reason);
        }}
      />
      <HandoverDrawer
        open={drawerMode?.type === 'handover'}
        app={app}
        apps={apps}
        onClose={() => setReviewDrawerMode(null)}
        onConfirm={doHandover}
      />
      <RejectDrawer
        open={drawerMode?.type === 'reject'}
        app={app}
        onClose={() => setReviewDrawerMode(null)}
        onConfirm={doReject}
      />
      <DenyDrawer
        open={drawerMode?.type === 'deny'}
        onClose={() => setReviewDrawerMode(null)}
        onConfirm={doDeny}
      />
      <AssignSalespersonDrawer
        shipper={
          salespersonOpen
            ? { id: app.id, name: app.company, salesUserId: app.salesUserId }
            : null
        }
        onClose={() => setSalespersonOpen(false)}
        onAssigned={(name) =>
          onNotify(`Salesperson for ${app.company}: ${name}`)
        }
      />
    </div>
  );
}
