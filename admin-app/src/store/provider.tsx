'use client';

import { useEffect, useState } from 'react';
import { setupListeners } from '@reduxjs/toolkit/query';
import { Provider } from 'react-redux';

import { AuthSessionBootstrap } from '@/components/auth/guards/AuthSessionBootstrap';
import { makeStore } from '@/store';
import type { StoreProviderProps } from '@/types/components/layout';

export function StoreProvider({ children }: StoreProviderProps) {
  const [store] = useState(makeStore);

  // Lets queries opt into `refetchOnFocus` (e.g. Placement's WhatsApp status polling).
  useEffect(() => setupListeners(store.dispatch), [store]);

  return (
    <Provider store={store}>
      <AuthSessionBootstrap>{children}</AuthSessionBootstrap>
    </Provider>
  );
}
