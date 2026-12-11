'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { CargoSection } from '@/components/post-as-shipper/load-form/CargoSection';
import { MovementSection } from '@/components/post-as-shipper/load-form/MovementSection';
import { NoteSection } from '@/components/post-as-shipper/load-form/NoteSection';
import { PostActionCard } from '@/components/post-as-shipper/load-form/PostActionCard';
import { PostPreview } from '@/components/post-as-shipper/load-form/PostPreview';
import { PriceSection } from '@/components/post-as-shipper/load-form/PriceSection';
import { ReviewDrawer } from '@/components/post-as-shipper/load-form/ReviewDrawer';
import { RouteSection } from '@/components/post-as-shipper/load-form/RouteSection';
import { CustomerBand } from '@/components/post-as-shipper/load-form/CustomerBand';
import { POST_LOAD_COPY } from '@/data/post-load-form-content';
import {
  PostShipperProvider,
  usePostLoadLookups,
} from '@/hooks/usePostLoadLookups';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { buildPostingBody, missingItems } from '@/lib/post-load-form';
import { usePostLoadForShipperMutation } from '@/store/api/loadsmartOpsApi';
import type { PostLoadFormProps } from '@/types/components/post-load-form';

/** The form, filled inside the chosen shipper's account. */
export function PostLoadFormView(props: PostLoadFormProps) {
  return (
    <PostShipperProvider value={props.shipper.id}>
      <PostLoadFormBody {...props} />
    </PostShipperProvider>
  );
}

function PostLoadFormBody({
  form,
  onChange: patch,
  shipper,
  request,
  onStageChange,
  onPosted,
}: PostLoadFormProps) {
  const [reviewing, setReviewing] = React.useState(false);
  const [postLoad, { isLoading: posting }] = usePostLoadForShipperMutation();
  const { upload, isUploading } = usePresignedUpload();
  const submitting = posting || isUploading;
  const { commodities } = usePostLoadLookups();
  // One key per attempt, kept across retries so a repeat never posts twice.
  const idempotencyKey = React.useRef<string | null>(null);
  const proofKey = React.useRef<{ file: File; key: string } | null>(null);
  const missing = React.useMemo(() => missingItems(form), [form]);

  const handleReview = () => {
    if (missing.length) {
      toast.warning(POST_LOAD_COPY.blockedToast, {
        description: missing[0].message,
      });
      return;
    }
    setReviewing(true);
    onStageChange('review');
  };

  const handlePost = async () => {
    if (!request.proofFile || !request.requestSource) return;
    try {
      // The proof is uploaded once, even if the post has to be retried.
      if (proofKey.current?.file !== request.proofFile) {
        const record = await upload(request.proofFile, 'loads/posting-request');
        proofKey.current = { file: request.proofFile, key: record.key };
      }
      idempotencyKey.current ??= crypto.randomUUID();
      const result = await postLoad({
        tenantId: shipper.id,
        idempotencyKey: idempotencyKey.current,
        body: {
          posting: buildPostingBody(form, commodities),
          request: {
            channel: request.requestSource as 'whatsapp' | 'call' | 'email',
            requestedBy: request.from.trim(),
            proofFileKey: proofKey.current.key,
          },
        },
      }).unwrap();
      const code = result.loads.map((load) => load.code).join(', ');
      toast.success(POST_LOAD_COPY.posted, {
        description: `${code} ${POST_LOAD_COPY.postedToast}`,
      });
      onPosted({
        code,
        postedAt: new Date().toISOString(),
        proof: request.proofFile.name,
        form,
        shipper,
      });
    } catch (error) {
      toast.error("Couldn't post the load", {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_384px] lg:items-start lg:gap-x-7">
        <div className="@container min-w-0 overflow-hidden rounded-[14px] border border-[#E2E8F0] bg-white">
          <CustomerBand form={form} onChange={patch} />
          <RouteSection form={form} onChange={patch} />
          <CargoSection form={form} onChange={patch} />
          <MovementSection form={form} missing={missing} onChange={patch} />
          <PriceSection form={form} onChange={patch} />
          <NoteSection form={form} onChange={patch} />
        </div>
        <div className="flex min-w-0 flex-col gap-[14px] lg:sticky lg:top-6">
          <PostPreview form={form} missing={missing} />
          <PostActionCard missing={missing} onReview={handleReview} />
        </div>
      </div>
      <ReviewDrawer
        open={reviewing}
        form={form}
        shipper={shipper}
        submitting={submitting}
        onEdit={() => {
          setReviewing(false);
          onStageChange('load');
        }}
        onPost={handlePost}
      />
    </div>
  );
}
