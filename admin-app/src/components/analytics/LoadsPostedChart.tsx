'use client';

import { Bar, BarChart, Cell, LabelList, XAxis } from 'recharts';

import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { formatShortDate, isSunday } from '@/lib/date';
import type { LoadsPostedChartProps } from '@/types/components/analytics';

const CHART_CONFIG = {
  loads: { label: 'Loads posted', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const SUNDAY_OPACITY = 0.15;

export function LoadsPostedChart({ data }: LoadsPostedChartProps) {
  const lastIndex = data.length - 1;
  // Only label the first, middle and last day to keep the axis readable.
  const ticks = Array.from(
    new Set([data[0], data[Math.floor(lastIndex / 2)], data[lastIndex]])
  )
    .filter(Boolean)
    .map((day) => day.date);

  return (
    <ChartContainer
      config={CHART_CONFIG}
      className="aspect-auto h-[220px] w-full px-4 pb-4"
    >
      <BarChart data={data} margin={{ top: 24, right: 8, left: 8 }}>
        <XAxis
          dataKey="date"
          ticks={ticks}
          tickFormatter={formatShortDate}
          tickLine={false}
          axisLine={false}
          interval={0}
        />
        <Bar dataKey="loads" fill="var(--color-loads)" radius={2}>
          {data.map((day) => (
            <Cell
              key={day.date}
              fillOpacity={isSunday(day.date) ? SUNDAY_OPACITY : 1}
            />
          ))}
          <LabelList
            dataKey="loads"
            position="top"
            className="fill-foreground"
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
