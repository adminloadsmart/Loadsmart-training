import { toast } from 'sonner';

export function showVerificationToast(msg: string) {
  if (msg === 'Pick a valid from-to range') {
    toast.warning('Invalid date range', {
      description: 'The "from" date must be on or before the "to" date.',
    });
    return;
  }

  const rangeApplied = msg.match(/^Range applied - (.+)$/);
  if (rangeApplied) {
    toast.success('Date range applied', {
      description: `Showing applications from ${rangeApplied[1]}.`,
    });
    return;
  }

  if (msg === 'Pick a template reason first') {
    toast.warning('Pick a template reason first', {
      description:
        'Select one of the listed rejection reasons before sending this decision.',
    });
    return;
  }

  if (msg === '"Other" requires free text') {
    toast.warning('Add the custom reason', {
      description:
        'Type the reason in the free-text field before sending this decision.',
    });
    return;
  }

  if (msg === 'Every document must be marked valid first') {
    toast.warning('Document checks are incomplete', {
      description:
        'Mark every submitted document as valid before approving this shipper.',
    });
    return;
  }

  if (msg === 'The premises visit must be completed first') {
    toast.warning('Physical KYC is still pending', {
      description:
        'Complete the premises visit before moving this shipper to final approval.',
    });
    return;
  }

  if (msg === 'A reason is mandatory') {
    toast.warning('Add a reason first', {
      description:
        'A denial reason is required before account access is stopped.',
    });
    return;
  }

  const docStatus = msg.match(/^(.+) — (Valid|Invalid)$/);
  if (docStatus) {
    const [, documentName, status] = docStatus;
    const isValid = status === 'Valid';

    toast[isValid ? 'success' : 'error'](
      `Document marked ${status.toLowerCase()}`,
      {
        description: `${documentName} has been saved as ${status.toLowerCase()}.`,
      }
    );
    return;
  }

  const requestUnavailable = msg.match(
    /^(.+) — requests aren't available for pre-submitted documents$/
  );
  if (requestUnavailable) {
    toast.info('Request action unavailable', {
      description: `${requestUnavailable[1]} was pre-submitted, so a new request cannot be sent from here.`,
    });
    return;
  }

  const uploadUnavailable = msg.match(
    /^(.+) — uploads aren't available for pre-submitted documents$/
  );
  if (uploadUnavailable) {
    toast.info('Upload action unavailable', {
      description: `${uploadUnavailable[1]} was pre-submitted, so uploads cannot be started from here.`,
    });
    return;
  }

  const approved = msg.match(/^(.*) approved — access granted$/);
  if (approved) {
    toast.success('Shipper approved', {
      description: `${approved[1]} now has platform access.`,
    });
    return;
  }

  if (msg === 'Rejection sent with the reason') {
    toast.success('Rejection sent', {
      description: 'The shipper has been notified with the selected reason.',
    });
    return;
  }

  if (
    msg ===
    'Rejected with template reason — user sees it with a Contact Support option'
  ) {
    toast.success('Rejection sent', {
      description:
        'The shipper will see the selected reason with a Contact Support option.',
    });
    return;
  }

  if (msg === 'Access denied — account stopped') {
    toast.error('Access denied', {
      description: 'The account has been stopped with the provided reason.',
    });
    return;
  }

  if (
    msg ===
    'Online verification marked complete — Physical KYC can now be handed over'
  ) {
    toast.success('Online verification completed', {
      description: 'Physical KYC can now be handed over.',
    });
    return;
  }

  if (msg.startsWith('Field visit marked complete')) {
    const assignee =
      msg.match(/back with (.*) for final approval/)?.[1] ??
      'the assigned verifier';

    toast.success('Field visit marked complete', {
      description: `Final approval is now back with ${assignee}.`,
    });
    return;
  }

  if (msg.startsWith('Handed over to ')) {
    const match = msg.match(
      /Handed over to (.*) for the physical KYC visit — returns to (.*) for final approval/
    );
    const agent = match?.[1] ?? 'the field agent';
    const assignee = match?.[2] ?? 'the assigned verifier';

    toast.success('Physical KYC handover complete', {
      description: `${agent} will handle the visit. Final approval returns to ${assignee}.`,
    });
    return;
  }

  if (msg.startsWith('Reassigned to ')) {
    const match = msg.match(
      /Reassigned to (.*) — returns to (.*) for final approval/
    );
    const agent = match?.[1] ?? 'the field agent';
    const assignee = match?.[2] ?? 'the assigned verifier';

    toast.success('Physical KYC reassigned', {
      description: `${agent} now owns the visit. Final approval returns to ${assignee}.`,
    });
    return;
  }

  const sourceOwner = msg.match(/^(.*) now owns this application end-to-end$/);
  if (sourceOwner) {
    toast.success('Verifier reassigned', {
      description: `${sourceOwner[1]} now owns this application end-to-end.`,
    });
    return;
  }

  const fieldOwner = msg.match(/^Field visit now with (.*)$/);
  if (fieldOwner) {
    toast.success('Field visit reassigned', {
      description: `${fieldOwner[1]} now owns the physical KYC visit.`,
    });
    return;
  }

  const fileUpdated = msg.match(
    /^(.+) — file (replaced|uploaded), status reset to Pending for re-review$/
  );
  if (fileUpdated) {
    const [, documentName, action] = fileUpdated;
    toast.success(`Document ${action}`, {
      description: `${documentName} is back to Pending — it needs to be judged again.`,
    });
    return;
  }

  if (msg === 'Application reopened — awaiting re-review') {
    toast.info('Application reopened', {
      description: 'The shipper is back in the queue for re-review.',
    });
    return;
  }

  toast.error('Verification update failed', {
    description: msg,
  });
}
