'use client';

import * as React from 'react';

import { Pip, RouteCell } from '@/components/load-console/LoadConsoleUi';
import { formatCurrency } from '@/data/load-console-data';
import { LOAD_BOARD_ROW_ACTION_CLASSES } from '@/data/load-console-ui';
import type { LoadBoardRowProps } from '@/types/components/load-console';

export function LoadBoardRow({
  leg,
  load,
  onRowClick,
  onActionClick,
  actionLabel,
  actionVariant,
}: LoadBoardRowProps) {
  const bestBid = leg.bids
    .filter((bid) => bid.status !== 'rejected')
    .sort((first, second) => first.amount - second.amount)[0];

  const openBids = leg.bids.filter((bid) => bid.status === 'open').length;

  const ourCut = leg.offer
    ? (leg.shipperPrice || 0) - (leg.carrier ? leg.carrier.amount : leg.offer)
    : null;

  const btnClass = LOAD_BOARD_ROW_ACTION_CLASSES[actionVariant];

  return (
    <tr
      className="cursor-pointer border-l-[3px] border-l-transparent transition-colors hover:border-l-primary hover:bg-muted/40"
      onClick={onRowClick}
    >
      {/* Leg */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        <div className="text-[13.5px] font-medium">{leg.id}</div>
        <div className="mt-0.5 text-[11.5px] text-muted-foreground">
          {load.cargo.commodity}
        </div>
      </td>
      {/* Shipper */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        <div className="text-[13.5px] font-semibold">{load.shipper.name}</div>
        {load.po ? (
          <div className="mt-0.5 text-[11.5px] text-muted-foreground">
            PO {load.po}
          </div>
        ) : null}
      </td>
      {/* Route */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        <RouteCell from={load.from} to={load.to} km={load.km} />
      </td>
      {/* Tonnage */}
      <td className="whitespace-nowrap px-4 py-4 text-center align-middle text-[13.5px] font-medium tabular-nums">
        {leg.tons} MT
      </td>
      {/* They pay */}
      <td className="whitespace-nowrap px-4 py-4 text-right align-middle text-[13.5px] font-medium tabular-nums">
        {formatCurrency(leg.shipperPrice || 0)}
      </td>
      {/* Published */}
      <td className="whitespace-nowrap px-4 py-4 text-right align-middle text-[13.5px] font-medium tabular-nums">
        {leg.offer ? (
          formatCurrency(leg.offer)
        ) : (
          <Pip text="Not Published" tone="amber" />
        )}
      </td>
      {/* Our cut */}
      <td className="whitespace-nowrap px-4 py-4 text-right align-middle text-[13.5px] font-semibold tabular-nums text-teal-600">
        {ourCut != null ? formatCurrency(ourCut) : '—'}
      </td>
      {/* Bids */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        {!leg.offer ? (
          <span className="text-muted-foreground">—</span>
        ) : leg.bids.length ? (
          <>
            <div className="text-[13.5px] font-semibold">{openBids} open</div>
            <div className="mt-0.5 text-[11.5px] text-muted-foreground">
              best {bestBid ? formatCurrency(bestBid.amount) : '—'}
            </div>
          </>
        ) : (
          <span className="text-[12.5px] text-muted-foreground">none yet</span>
        )}
      </td>
      {/* Carrier */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        {leg.carrier ? (
          <>
            <div className="text-[13.5px] font-semibold">
              {leg.carrier.name}
            </div>
            <div className="mt-0.5 text-[11.5px] text-muted-foreground">
              {leg.carrier.truckNo}
            </div>
          </>
        ) : (
          <Pip text="Not Sourced" tone="muted" />
        )}
      </td>
      {/* Quote */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        {leg.quote ? (
          leg.quote.status === 'pending' ? (
            <Pip text="With Shipper" tone="amber" />
          ) : leg.quote.status === 'accepted' ? (
            <Pip text="Approved" tone="green" />
          ) : (
            <Pip text="Declined" tone="red" />
          )
        ) : (
          <Pip text="Not Sent" tone="muted" />
        )}
      </td>
      {/* Action */}
      <td
        className="whitespace-nowrap px-4 py-4 align-middle"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onActionClick}
          className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${btnClass}`}
        >
          {actionLabel}
        </button>
      </td>
    </tr>
  );
}
