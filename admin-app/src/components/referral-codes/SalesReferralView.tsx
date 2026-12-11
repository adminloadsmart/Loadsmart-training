'use client';

import { motion } from 'framer-motion';

import { CommonKpiTile } from '@/components/admin/ui/CommonKpiTile';
import { DESK_APPLICATIONS } from '@/data/desk-application-data';
import {
  REFERRAL_CODES,
  SALES_APPROVED_FROM_CODE,
  SALES_SIGNUPS_PREVIEW_COUNT,
} from '@/data/referral-code-data';
import { getOrderedRevealMotion } from '@/lib/animations';
import type { SalesReferralViewProps } from '@/types/components/referral-codes';

// There is no self-service "my referral codes" endpoint on the backend yet
// (a sales rep can't fetch their own codes/performance through their own
// session — only platform_admin can query GET /admin/referral-codes). Until
// that gap is closed, this view stays on placeholder data.
export function SalesReferralView({ ownerName }: SalesReferralViewProps) {
  const mine = REFERRAL_CODES.filter((c) => c.owner === ownerName);
  const preview = DESK_APPLICATIONS.slice(0, SALES_SIGNUPS_PREVIEW_COUNT);

  return (
    <div className="flex flex-col gap-[18px]">
      <motion.div
        {...getOrderedRevealMotion(0)}
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {mine.length ? (
          mine.map((code) => (
            <CommonKpiTile
              key={code.id}
              value={code.code}
              label="My Referral Code"
              trend={`${code.status} · valid till ${code.validTill}`}
            />
          ))
        ) : (
          <CommonKpiTile value="—" label="No Code Yet" />
        )}
        <CommonKpiTile
          value={mine.reduce((sum, code) => sum + code.signups, 0)}
          label="Signups via My Code"
          trend="tracked per person"
        />
        <CommonKpiTile
          value={SALES_APPROVED_FROM_CODE}
          label="Approved"
          trend="drives my incentive"
        />
      </motion.div>

      <motion.div
        {...getOrderedRevealMotion(2)}
        className="overflow-hidden rounded-[16px] border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
      >
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-5 py-4">
          <h3 className="font-poppins text-[15px] font-bold text-slate-900">
            My Signups
          </h3>
          <span className="ml-auto text-[12px] font-medium text-slate-500">
            Status Only — The Verification Queue is Not Mine
          </span>
        </div>
        <div className="divide-y divide-slate-200/80">
          {preview.map((application) => (
            <div
              key={application.id}
              className="flex items-center gap-3 px-5 py-[18px]"
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  application.status === 'approved'
                    ? 'bg-success'
                    : 'bg-warning'
                }`}
              />
              <div>
                <div className="text-[14px] font-bold text-slate-900">
                  {application.company}
                </div>
                <div className="mt-1 text-[11.5px] font-semibold text-slate-500">
                  {application.city} ·{' '}
                  {application.status === 'approved'
                    ? 'approved'
                    : 'in verification'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div {...getOrderedRevealMotion(3)}>
        <p className="text-[11.5px] font-medium text-slate-500">
          Attribution Only — The Verification Queue and Console Finances Belong
          to Other Roles.
        </p>
      </motion.div>
    </div>
  );
}
