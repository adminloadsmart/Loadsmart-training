import type { DeskApplication, JourneyStage, PipTone } from '@/types/common';

export const OPEN_STATUSES: DeskApplication['status'][] = [
  'pending',
  'partial',
];

export const stageOf = (application: DeskApplication): JourneyStage => {
  if (application.status === 'approved') return 'done';
  if (application.status === 'rejected') return 'closed';
  if (application.physical === 'not_started') return 'online';
  if (application.physical === 'scheduled') return 'physical';
  return 'final';
};

export const stageLabel = (
  application: DeskApplication
): { label: string; tone: PipTone } => {
  const stage = stageOf(application);
  const map: Record<JourneyStage, { label: string; tone: PipTone }> = {
    online: { label: '① Online KYC', tone: 'blue' },
    physical: { label: '② Physical KYC · Field', tone: 'orange' },
    final: { label: '③ Final Approval', tone: 'amber' },
    done: { label: 'Journey Complete', tone: 'green' },
    closed: { label: 'Rejected — Reopen via Re-Upload', tone: 'red' },
  };
  return map[stage];
};

export const openApplications = (applications: DeskApplication[]) =>
  applications.filter((application) =>
    OPEN_STATUSES.includes(application.status)
  );

export const oldestFirst = (applications: DeskApplication[]) =>
  [...applications].sort(
    (a, b) =>
      new Date(a.createdAt ?? 0).getTime() -
      new Date(b.createdAt ?? 0).getTime()
  );
