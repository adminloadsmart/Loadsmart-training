'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { run, send, upload } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { invNoErr } from '@/components/receivables/model/ops';
import { tlabel } from '@/components/receivables/model/rules';
import { commit, overlay, S } from '@/components/receivables/model/store';
import type { Combined, Ticket } from '@/components/receivables/model/types';
import { INR } from '@/components/receivables/model/util';
import {
  Cancel,
  Drawer,
  FileInput,
  MUT,
  Note,
  SM,
  useForm,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { Save } from '@/components/receivables/drawers/ticket/Save';

// The Zoho invoice PDF and its number, for one ticket or one load of a combined invoice.
export function PdfDrawer({
  t: ticket,
  c: combined,
}: {
  t: Ticket;
  c?: Combined;
}) {
  const existingPdf = combined ? combined.pdfs[ticket.id] : ticket.draft.pdf;
  const form = useForm({ no: existingPdf?.no || '' });
  const [file, setFile] = React.useState<File | null>(null);
  const save = () => {
    const invoiceNumber = form.v.no.toUpperCase();
    let errorMessage = invNoErr(invoiceNumber);
    if (
      !errorMessage &&
      combined &&
      Object.entries(combined.pdfs).some(
        ([loadTicketId, pdf]) =>
          loadTicketId !== ticket.id && pdf.no === invoiceNumber
      )
    )
      errorMessage = 'Already used for another load in this combined invoice';
    // A saved invoice is replaced as a whole, so its PDF is chosen again.
    const canKeepFile = !!combined && !!existingPdf;
    const isValid = form.check({
      file: file || canKeepFile ? '' : 'Choose the PDF from Zoho',
      no: errorMessage,
    });
    if (!isValid) return;
    // A saved combined invoice (its send failed) can't swap one PDF: it is cancelled and redone.
    if (combined && combined.id !== 'new') {
      toast.error(
        'Cancel this combined invoice and start it again to change a PDF'
      );
      return;
    }
    if (combined) {
      run(async () => {
        const draft = S.cmbDraft!;
        const key = file
          ? await upload(file, 'loads/invoice')
          : draft.pdfs[ticket.id].key;
        draft.pdfs[ticket.id] = {
          file: file?.name ?? draft.pdfs[ticket.id].file,
          key,
          no: invoiceNumber,
        };
        overlay.drawer = null;
        commit();
      }, 'Invoice saved');
      return;
    }
    run(
      async () =>
        send(
          arApi.endpoints.uploadArInvoice.initiate({
            ticketId: ticket.id,
            body: {
              invoiceNumber,
              pdfFileKey: await upload(file!, 'loads/invoice'),
            },
          })
        ),
      'Invoice PDF saved'
    );
  };
  return (
    <Drawer
      title={
        combined ? `Zoho invoice · ${ticket.lid}` : 'Upload Zoho invoice PDF'
      }
      foot={
        <>
          <Save onClick={save} />
          <Cancel />
        </>
      }
    >
      <Note kind="ctx">
        {combined ? ticket.lid : tlabel(ticket)} · balance{' '}
        {INR(ticket.invoiceDefault?.amount ?? ticket.srv.toCollect)}
      </Note>
      <CommonFormField
        label="Zoho invoice PDF"
        required={!(combined && existingPdf)}
        error={form.err.file}
      >
        <FileInput accept=".pdf" onFile={setFile} bad={!!form.err.file} />
      </CommonFormField>
      {existingPdf && combined && (
        <div className={cn(SM, MUT)}>
          Current file: {existingPdf.file}. Leave empty to keep it.
        </div>
      )}
      <CommonFormField
        label="Invoice number from the PDF"
        required
        error={form.err.no}
      >
        <Input
          placeholder="e.g. INV-000452"
          autoComplete="off"
          {...form.input('no')}
          className="uppercase"
        />
      </CommonFormField>
    </Drawer>
  );
}
