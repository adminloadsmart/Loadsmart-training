'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useAddBrokerNoteMutation } from '@/store/api/loadsmartOpsApi';

type Props = {
  brokerId: string;
  brokerName: string;
  open: boolean;
  onClose: () => void;
};

export function LogNoteDialog({ brokerId, brokerName, open, onClose }: Props) {
  const [addNote, { isLoading }] = useAddBrokerNoteMutation();
  const [text, setText] = React.useState('');

  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setText('');
  }

  const submit = async () => {
    const body = text.trim();
    if (!body) return;
    try {
      await addNote({ brokerId, body }).unwrap();
      toast.success('Note logged');
      onClose();
    } catch (error) {
      toast.error('Could not log the note', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Log note</DialogTitle>
          <DialogDescription>
            Added to {brokerName}&apos;s activity.
          </DialogDescription>
        </DialogHeader>
        <CommonTextarea
          autoFocus
          rows={4}
          maxLength={1000}
          value={text}
          placeholder="e.g. Can source 2 multi-axle trucks for Ludhiana tomorrow"
          aria-label="Note"
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <CommonButton label="Cancel" variant="outline" onClick={onClose} />
          <CommonButton
            label={isLoading ? 'Saving…' : 'Save note'}
            onClick={submit}
            disabled={!text.trim() || isLoading}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
