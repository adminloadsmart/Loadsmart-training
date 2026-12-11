'use client';

import * as React from 'react';

import type {
  PostDraft,
  PostLoadForm,
} from '@/types/components/post-load-form';

const STORAGE_PREFIX = 'post-as-shipper-draft:';

const storageKey = (shipperId: string) => `${STORAGE_PREFIX}${shipperId}`;

function readDraft(shipperId: string): PostDraft | null {
  try {
    const raw = window.localStorage.getItem(storageKey(shipperId));
    return raw ? (JSON.parse(raw) as PostDraft) : null;
  } catch {
    return null;
  }
}

/**
 * One draft per shipper. Stored in the browser for now; swap the three
 * functions below for RTK Query endpoints once the backend has drafts.
 */
export function usePostLoadDraft(shipperId: string | null) {
  // Bumped after every write so the memo below re-reads storage.
  const [version, setVersion] = React.useState(0);
  const draft = React.useMemo(
    () => (shipperId ? readDraft(shipperId) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shipperId, version]
  );

  const saveDraft = React.useCallback(
    (form: PostLoadForm): boolean => {
      if (!shipperId) return false;
      const next: PostDraft = {
        code: draft?.code ?? `DR-${Math.floor(1000 + Math.random() * 9000)}`,
        savedAt: new Date().toISOString(),
        form,
      };
      try {
        window.localStorage.setItem(
          storageKey(shipperId),
          JSON.stringify(next)
        );
      } catch {
        return false;
      }
      setVersion((current) => current + 1);
      return true;
    },
    [shipperId, draft?.code]
  );

  const discardDraft = React.useCallback(() => {
    if (shipperId) {
      try {
        window.localStorage.removeItem(storageKey(shipperId));
      } catch {
        // Nothing stored that we could remove.
      }
    }
    setVersion((current) => current + 1);
  }, [shipperId]);

  return { draft, saveDraft, discardDraft };
}
