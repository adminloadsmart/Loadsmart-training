import type { FloorBlock } from '@/types/placement-v2';

/** The 409 `below_floor` details, when that is what the backend refused with (the floor prompt's
 *  numbers); null for any other error. */
export function floorBlockOf(error: unknown): FloorBlock | null {
  const details = (error as { data?: { error?: { details?: unknown } } })?.data
    ?.error?.details as Partial<FloorBlock> | undefined;
  return details?.reason === 'below_floor' ? (details as FloorBlock) : null;
}
