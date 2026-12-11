'use client';

import { AlertTriangle, Check, Clock, Upload } from 'lucide-react';

import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import { TrackingSectionHeader } from '@/components/tracking/ui/TrackingUi';
import { BUTTON, GATE, LAYOUT, TEXT } from '@/data/console-ui';
import {
  DOC_META,
  GATE_ORDER,
  STATE_PILL,
  stateOf,
} from '@/data/tracking-documents';
import { cn } from '@/lib/utils';
import type {
  DocumentGateState,
  TrackingDocument,
  TrackingDocumentId,
} from '@/types/components/tracking';

/** The papers Loaded, the advance and delivery wait for. */
export function DocumentGate({
  documents,
  viewingId,
  onUpload,
  onView,
  onApprove,
}: {
  documents: TrackingDocument[];
  viewingId: TrackingDocumentId | null;
  /** A row's id from that row's button, 'any' from the header's. */
  onUpload: (id: TrackingDocumentId | 'any') => void;
  onView: (doc: TrackingDocument) => Promise<void>;
  onApprove: (doc: TrackingDocument) => Promise<void>;
}) {
  return (
    <div className={GATE.base}>
      <TrackingSectionHeader
        title="Needed for Loaded, the advance and delivery"
        action={
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
            onClick={() => onUpload('any')}
          >
            <Upload />
            Upload document
          </button>
        }
      />
      <ul className={GATE.list}>
        {GATE_ORDER.map((id) => {
          const doc = documents.find((item) => item.id === id);
          const state: DocumentGateState = doc ? stateOf(doc) : 'missing';
          return (
            <li key={id}>
              <span className={cn(GATE.icon, GATE[state])}>
                {state === 'approved' ? (
                  <Check />
                ) : state === 'pending' ? (
                  <Clock />
                ) : (
                  <AlertTriangle />
                )}
              </span>
              <div className={LAYOUT.fill}>
                <div className={TEXT.strong}>{DOC_META[id].label}</div>
                <div className={TEXT.sub}>{DOC_META[id].need}</div>
              </div>
              <TrackingTag
                label={STATE_PILL[state].label}
                tone={STATE_PILL[state].tone}
              />
              {state === 'missing' ? (
                <button
                  type="button"
                  className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
                  onClick={() => onUpload(id)}
                >
                  Upload
                </button>
              ) : null}
              {state === 'pending' && doc ? (
                <>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
                    disabled={viewingId === id}
                    onClick={() => void onView(doc)}
                  >
                    {viewingId === id ? 'Opening…' : 'View'}
                  </button>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.green, BUTTON.small)}
                    onClick={() => void onApprove(doc)}
                  >
                    <Check />
                    Approve
                  </button>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
