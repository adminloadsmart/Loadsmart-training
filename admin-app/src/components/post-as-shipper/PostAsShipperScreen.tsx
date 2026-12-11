'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { DraftBar } from '@/components/post-as-shipper/load-form/DraftBar';
import {
  DiscardDraftModal,
  SaveDraftModal,
} from '@/components/post-as-shipper/load-form/DraftModals';
import { PostLoadFormView } from '@/components/post-as-shipper/load-form/PostLoadFormView';
import { PostedStep } from '@/components/post-as-shipper/load-form/PostedStep';
import { PostingReasonPanel } from '@/components/post-as-shipper/PostingReasonPanel';
import { PostingStepper } from '@/components/post-as-shipper/PostingStepper';
import { ShipperPicker } from '@/components/post-as-shipper/ShipperPicker';
import {
  EMPTY_REASON_FORM,
  POST_AS_SHIPPER_PAGE,
  POSTING_STEPS,
} from '@/data/post-as-shipper-content';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { usePostLoadDraft } from '@/hooks/usePostLoadDraft';
import { usePostShippers } from '@/hooks/usePostShippers';
import { getOrderedRevealMotion } from '@/lib/animations';
import {
  draftSummary,
  formatSavedAgo,
  formSignature,
  initialPostLoadForm,
} from '@/lib/post-load-form';
import { POST_LOAD_COPY } from '@/data/post-load-form-content';
import type {
  PostedLoad,
  PostLoadForm,
} from '@/types/components/post-load-form';
import type {
  PostShipper,
  PostingReasonForm,
  PostingStepId,
} from '@/types/components/post-as-shipper';

export function PostAsShipperScreen() {
  const [step, setStep] = React.useState<PostingStepId>('shipper');
  const [search, setSearch] = React.useState('');
  const [selectedShipper, setSelectedShipper] =
    React.useState<PostShipper | null>(null);
  const [form, setForm] = React.useState<PostingReasonForm>(EMPTY_REASON_FORM);
  const [posted, setPosted] = React.useState<PostedLoad | null>(null);
  const [loadForm, setLoadForm] =
    React.useState<PostLoadForm>(initialPostLoadForm);
  // Signature of the form as last saved (or first opened), to spot edits.
  const [savedSignature, setSavedSignature] = React.useState(() =>
    formSignature(initialPostLoadForm())
  );
  const [discardOpen, setDiscardOpen] = React.useState(false);
  const router = useRouter();
  const { shippers, isLoading, isError } = usePostShippers(search);
  const { draft, saveDraft, discardDraft } = usePostLoadDraft(
    selectedShipper?.id ?? null
  );
  const inForm = step === 'load' || step === 'review';
  const hasUnsavedChanges =
    inForm && formSignature(loadForm) !== savedSignature;
  const leaveGuard = useLeaveGuard(hasUnsavedChanges);
  const summary = draftSummary(loadForm);
  const modalOpen = leaveGuard.pending !== null;

  const patchForm = React.useCallback(
    (update: Partial<PostLoadForm>) =>
      setLoadForm((current) => ({ ...current, ...update })),
    []
  );

  const handleSaveDraft = (): boolean => {
    const saved = saveDraft(loadForm);
    if (saved) {
      setSavedSignature(formSignature(loadForm));
      toast.success(POST_LOAD_COPY.draftSaved);
    }
    return saved;
  };

  const handleLeave = () => {
    if (leaveGuard.pending) leaveGuard.leave(leaveGuard.pending);
  };

  const handleSaveAndLeave = () => {
    if (handleSaveDraft()) handleLeave();
  };

  const handleKeepEditing = () => {
    leaveGuard.stay();
  };

  const handleDiscardDraft = () => {
    discardDraft();
    const fresh = initialPostLoadForm();
    setLoadForm(fresh);
    setSavedSignature(formSignature(fresh));
    setDiscardOpen(false);
    setStep('load');
    toast.success(POST_LOAD_COPY.draftDiscarded);
  };
  const canContinue =
    selectedShipper !== null &&
    selectedShipper.status === 'approved' &&
    form.requestSource !== '' &&
    form.from.trim() !== '' &&
    form.proofFile !== null;

  // Opening the shipper's account starts the post-load form; both entry
  // points need the posting reason filled in first.
  const startPosting = () => {
    if (!canContinue) {
      toast.warning(POST_AS_SHIPPER_PAGE.incompleteToast, {
        description: POST_AS_SHIPPER_PAGE.incompleteToastNote,
      });
      return;
    }
    const restored = draft?.form ?? initialPostLoadForm();
    setLoadForm(restored);
    setSavedSignature(formSignature(restored));
    if (draft) toast.info(POST_LOAD_COPY.draftRestored);
    setStep('load');
  };

  const resetFlow = () => {
    setForm(EMPTY_REASON_FORM);
    setSelectedShipper(null);
    setPosted(null);
    setStep('shipper');
  };

  return (
    <div className="flex flex-col gap-6">
      <motion.div
        {...getOrderedRevealMotion(0)}
        className="flex flex-col gap-4"
      >
        <h2 className="font-poppins text-[24px] font-bold text-foreground">
          {POST_AS_SHIPPER_PAGE.heading}
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PostingStepper steps={POSTING_STEPS} activeId={step} />
          {inForm ? (
            <DraftBar
              hasDraft={draft !== null}
              saving={false}
              onSave={handleSaveDraft}
              onDiscard={() => setDiscardOpen(true)}
            />
          ) : null}
        </div>
      </motion.div>

      {step === 'shipper' ? (
        <motion.div
          {...getOrderedRevealMotion(1)}
          className="flex flex-col gap-4"
        >
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <ShipperPicker
              shippers={shippers}
              isLoading={isLoading}
              isError={isError}
              search={search}
              onSearchChange={setSearch}
              selectedId={selectedShipper?.id ?? null}
              onSelect={(id) =>
                setSelectedShipper(
                  shippers.find((shipper) => shipper.id === id) ?? null
                )
              }
            />
            <PostingReasonPanel
              form={form}
              onChange={setForm}
              shipperName={selectedShipper?.name ?? null}
              onOpenAccount={startPosting}
            />
          </div>
        </motion.div>
      ) : null}

      {(step === 'load' || step === 'review') && selectedShipper ? (
        <div className="flex flex-col gap-4">
          <PostLoadFormView
            form={loadForm}
            onChange={patchForm}
            shipper={selectedShipper}
            request={form}
            onStageChange={setStep}
            onPosted={(result) => {
              discardDraft();
              setPosted(result);
              setStep('posted');
            }}
          />
        </div>
      ) : null}

      {step === 'posted' && posted ? (
        <PostedStep
          posted={posted}
          onPostAnother={resetFlow}
          onOpenLoads={() => router.push('/all-loads')}
        />
      ) : null}
      <SaveDraftModal
        open={modalOpen}
        summary={summary}
        saving={false}
        onSave={handleSaveAndLeave}
        onLeave={handleLeave}
        onKeepEditing={handleKeepEditing}
      />
      <DiscardDraftModal
        open={discardOpen}
        summary={draftSummary(draft?.form ?? loadForm)}
        code={draft?.code ?? null}
        savedAgo={draft ? formatSavedAgo(draft.savedAt) : null}
        onDiscard={handleDiscardDraft}
        onKeep={() => setDiscardOpen(false)}
      />
    </div>
  );
}
