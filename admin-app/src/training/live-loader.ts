// Registered after the samples, so live handlers win (the registry checks newest first).
if (process.env.NEXT_PUBLIC_TRAINING_LIVE === '1') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@/training/live');
}
export {};
