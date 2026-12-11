import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatInr = (value: number) =>
  `₹${Math.round(value).toLocaleString('en-IN')}`;

export const scaleToRange = (value: number, days: number) =>
  Math.max(1, Math.round(value * (days / 15)));

export const humanizeSnakeCase = (value: string) =>
  value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
