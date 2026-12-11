import * as React from 'react';

const TICK_MS = 60_000;

/** The current time, refreshed every minute (drives time-based form rules). */
export function useNow(): Date {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}
