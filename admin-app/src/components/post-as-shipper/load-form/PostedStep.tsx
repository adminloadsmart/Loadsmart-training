import { Check } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { AnalyticsPanel } from '@/components/analytics/AnalyticsPanel';
import { POST_LOAD_COPY } from '@/data/post-load-form-content';
import {
  buildMessagePreview,
  formatDateTime,
  formatTime,
} from '@/lib/post-load-form';
import type { PostedStepProps } from '@/types/components/post-load-form';

export function PostedStep({
  posted,
  onPostAnother,
  onOpenLoads,
}: PostedStepProps) {
  const { form, shipper } = posted;
  const time = formatTime(posted.postedAt);
  const happened = POST_LOAD_COPY.happened;
  const items = [
    happened.added(shipper.name),
    happened.told(time),
    happened.sourcing,
    ...(posted.proof ? [happened.proof(posted.proof)] : []),
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <AnalyticsPanel>
          <div className="flex items-center gap-4 px-6 pb-6">
            <span className="flex size-10 items-center justify-center rounded-full bg-success/15 text-success">
              <Check className="size-5" />
            </span>
            <div>
              <h3 className="font-poppins text-[22px] font-bold">
                {posted.code} {POST_LOAD_COPY.postedTitle}
              </h3>
              <p className="text-[12px] text-muted-foreground">
                {time} · {POST_LOAD_COPY.postedTag}
              </p>
            </div>
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel title={POST_LOAD_COPY.happenedTitle}>
          <ul className="px-6 pb-3">
            {items.map((item) => (
              <li
                key={item.title}
                className="flex gap-3 border-b border-border py-4 last:border-b-0"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                  <Check className="size-3" />
                </span>
                <div>
                  <div className="text-[14px] font-semibold">{item.title}</div>
                  <div className="mt-0.5 text-[12px] text-muted-foreground">
                    {item.meta}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </AnalyticsPanel>
      </div>

      <div className="flex flex-col gap-5">
        <AnalyticsPanel title={POST_LOAD_COPY.shipperGotTitle}>
          <div className="px-6 pb-6">
            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <div className="text-[12px] font-semibold">
                {POST_LOAD_COPY.shipperGotHeading}
              </div>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-[12px] leading-6">
                {`${posted.code} · ${form.pickup?.city ?? ''} → ${form.drop?.city ?? ''} · ${formatDateTime(form.pickupAt)}`}
              </pre>
              <details className="mt-3 text-[11.5px] text-muted-foreground">
                <summary className="cursor-pointer">
                  {POST_LOAD_COPY.seeMessage}
                </summary>
                <pre className="mt-2 whitespace-pre-wrap font-sans">
                  {buildMessagePreview(form)}
                </pre>
              </details>
              <CommonButton
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={onOpenLoads}
                label={POST_LOAD_COPY.viewLoad}
              />
            </div>
          </div>
        </AnalyticsPanel>

        <AnalyticsPanel title={POST_LOAD_COPY.nextTitle}>
          <div className="flex flex-col gap-3 px-6 pb-6">
            <CommonButton
              type="button"
              size="default"
              className="w-full"
              onClick={onPostAnother}
              label={`${POST_LOAD_COPY.postAnotherFor} ${shipper.name.split(' ')[0]}`}
            />
            <CommonButton
              type="button"
              variant="outline"
              size="default"
              className="w-full"
              onClick={onOpenLoads}
              label={POST_LOAD_COPY.openInTheirLoads}
            />
          </div>
        </AnalyticsPanel>
      </div>
    </div>
  );
}
