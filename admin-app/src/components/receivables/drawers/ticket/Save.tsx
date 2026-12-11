'use client';

import * as React from 'react';
import { Button } from '@/components/receivables/ui-button';

export const Save = ({
  onClick,
  children = 'Save',
}: {
  onClick: () => void;
  children?: React.ReactNode;
}) => (
  <Button size="sm" onClick={onClick}>
    {children}
  </Button>
);
