'use client';

import { motion } from 'framer-motion';

import { CommonKpiTile } from '@/components/admin/ui/CommonKpiTile';
import { getOrderedRevealMotion } from '@/lib/animations';
import type { SummaryCardTone } from '@/types/components/verification-queue';
import type { SummaryCardsProps } from '@/types/components/verification-queue';

const TONE_ACCENT_CLASSES: Record<SummaryCardTone, string> = {
  blue: 'bg-primary',
  amber: 'bg-warning',
  red: 'bg-error',
  green: 'bg-success',
};

// Value text needs stronger contrast than the flat role hue gives on a white
// tile (green/red/amber/teal read too light at 4.5:1) — darker same-family
// shades keep them legible while staying in the right hue family.
const TONE_VALUE_CLASSES: Record<SummaryCardTone, string> = {
  blue: 'text-primary',
  amber: 'text-amber-600',
  red: 'text-red-600',
  green: 'text-green-600',
};

export function SummaryCards({ cards }: SummaryCardsProps) {
  return (
    <motion.div
      key="vq-summary-cards"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      {...getOrderedRevealMotion(0)}
    >
      {cards.map((card) => (
        <CommonKpiTile
          key={card.id}
          value={card.value}
          label={card.label}
          trend={card.sub}
          accentClassName={TONE_ACCENT_CLASSES[card.tone]}
          valueClassName={TONE_VALUE_CLASSES[card.tone]}
        />
      ))}
    </motion.div>
  );
}
