'use client';

import { Image as ImageIcon } from 'lucide-react';

import { LicencePhoto } from '@/components/placement/detail/LicencePhoto';
import {
  DOCUMENT_ICON,
  LAYOUT,
  SIDE_LIST_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { cn } from '@/lib/utils';
import type { PodDeliveryTabProps, PodFile } from '@/types/components/tracking';

/** The POD's front and back, with their previews. */
export function PodImages({
  pod,
  files,
}: {
  pod: NonNullable<PodDeliveryTabProps['detail']['pod']>;
  files: { front?: PodFile; back?: PodFile };
}) {
  return (
    <ul className={SIDE_LIST_CLASSES}>
      {(['front', 'back'] as const).map((side) =>
        pod[side] ? (
          <li key={side}>
            <span className={cn(DOCUMENT_ICON.base, DOCUMENT_ICON.image)}>
              <ImageIcon />
            </span>
            <div className={LAYOUT.fill}>
              <div className={cn(TEXT.strong, '!text-[13.5px]')}>
                {pod[side]}
              </div>
              <div className={TEXT.sub}>
                {side === 'front' ? 'Front' : 'Back'}
              </div>
            </div>
            <LicencePhoto
              fileKey={files[side]?.fileKey ?? null}
              url={files[side]?.downloadUrl ?? null}
              label={`POD ${side}`}
              className="h-12 w-16"
            />
          </li>
        ) : null
      )}
    </ul>
  );
}
