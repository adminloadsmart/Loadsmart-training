'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { ArrowRight, Pencil, Plus, Trash2, Zap } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonConfirmDialog } from '@/components/admin/ui/CommonConfirmDialog';
import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import { CommonKpiTile } from '@/components/admin/ui/CommonKpiTile';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { Pip } from '@/components/admin/ui/Pip';
import { TableLoadingState } from '@/components/admin/ui/TableLoadingState';
import { AddTeamMemberDrawer } from '@/components/employees/AddTeamMemberDrawer';
import { EditReferralDrawer } from '@/components/referral-codes/EditReferralDrawer';
import { GenerateReferralDrawer } from '@/components/referral-codes/GenerateReferralDrawer';
import { LIST_TABLE_MIN_HEIGHT } from '@/data/common/admin-ui';
import { SALESPERSON_PRESET } from '@/data/employees-data';
import {
  REFERRAL_STATUS_META,
  REFERRAL_TABLE_COLUMN_WIDTHS,
  REFERRAL_TABLE_HEADERS,
} from '@/data/referral-code-data';
import { getOrderedRevealMotion } from '@/lib/animations';
import type { AdminReferralViewProps } from '@/types/components/referral-codes';
import type {
  ReferralCodeRecord,
  ReferralCodeSettableStatus,
} from '@/types/referral-code';

const formatDate = (value: string | null) =>
  value ? format(new Date(value), 'd MMM yyyy') : 'No Limit';

export function AdminReferralView({
  codes,
  total,
  summary,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isCodesLoading,
  salesStaff,
  isStaffLoading,
  isGenerating,
  isSaving,
  isUpdatingStatus,
  isDeleting,
  onSetStatus,
  onEdit,
  onDelete,
  onGenerate,
}: AdminReferralViewProps) {
  const [generateOpen, setGenerateOpen] = React.useState(false);
  const [addSalespersonOpen, setAddSalespersonOpen] = React.useState(false);
  const [editingCode, setEditingCode] =
    React.useState<ReferralCodeRecord | null>(null);
  const [statusChange, setStatusChange] = React.useState<{
    code: ReferralCodeRecord;
    status: ReferralCodeSettableStatus;
  } | null>(null);
  const [deletingCode, setDeletingCode] =
    React.useState<ReferralCodeRecord | null>(null);

  const isLoading = isCodesLoading || isStaffLoading;

  return (
    <div className="flex h-full min-h-0 flex-col gap-[18px]">
      <motion.div
        {...getOrderedRevealMotion(0)}
        className="grid shrink-0 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <CommonKpiTile
          value={summary?.active ?? 0}
          label="Active Codes"
          trend="Usable at Signup Right Now"
          accentClassName="bg-success"
          valueClassName="text-green-600"
        />
        <CommonKpiTile
          value={summary?.total ?? 0}
          label="Total Codes"
          trend="Issued to Salespeople to Date"
          accentClassName="bg-primary"
          valueClassName="text-primary"
        />
        <CommonKpiTile
          value={summary?.revoked ?? 0}
          label="Revoked Codes"
          trend="Blocked from New Signups"
          accentClassName="bg-error"
          valueClassName="text-red-600"
        />
      </motion.div>

      <motion.div
        {...getOrderedRevealMotion(1)}
        className="flex shrink-0 flex-wrap items-center gap-3"
      >
        <span className="text-[12.5px] font-semibold text-slate-500">
          Every Salesperson Gets Their Own Code — Signups Carry it, Approvals
          Attribute to Them.
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <CommonButton
            label={
              <>
                <Zap className="h-3.5 w-3.5" />
                Code for an Existing Salesperson
              </>
            }
            className="h-10 rounded-[9px] bg-brand-orange px-4 text-[14px] font-bold shadow-[0_8px_18px_rgba(234,88,12,0.20)] hover:bg-brand-orange/90"
            onClick={() => setGenerateOpen(true)}
          />
          <CommonButton
            label={
              <>
                <Plus className="h-4 w-4" />
                Add a Salesperson (Code Comes with Them)
                <ArrowRight className="h-4 w-4" />
              </>
            }
            variant="outline"
            className="h-10 rounded-[9px] border-slate-200 bg-white px-4 text-[14px] font-bold text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.08)] hover:bg-slate-50"
            onClick={() => setAddSalespersonOpen(true)}
          />
        </div>
      </motion.div>

      <motion.div
        {...getOrderedRevealMotion(2)}
        className="flex flex-1 flex-col overflow-hidden rounded-[16px] border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
        style={{ minHeight: LIST_TABLE_MIN_HEIGHT }}
      >
        {isLoading ? (
          <TableLoadingState
            label="Loading Referral Codes…"
            className="flex-1 rounded-none border-0 shadow-none"
          />
        ) : (
          <CommonDataTable
            headers={REFERRAL_TABLE_HEADERS}
            columnWidths={REFERRAL_TABLE_COLUMN_WIDTHS}
            minWidth="w-full min-w-[1150px]"
            className="rounded-none border-0 shadow-none"
            fillHeight
          >
            {codes.length ? (
              codes.map((code) => {
                const owner = code.owner;
                const status = code.status ?? 'active';
                const isRevoked = status === 'revoked';
                return (
                  <tr
                    key={code.id}
                    className="border-b border-l-[3px] border-l-transparent border-slate-200/80  last:border-b-0 hover:border-l-primary hover:bg-muted/40"
                  >
                    <td className="whitespace-nowrap px-4 py-4 align-middle text-[14px] font-medium text-slate-700">
                      {code.code}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      <div className="text-[14px] font-medium text-slate-700">
                        {owner?.fullName ??
                          (code.ownerUserId
                            ? 'Unknown Salesperson'
                            : 'No Employee Assigned')}
                        {owner?.deletedAt ? (
                          <span className="ml-1.5 text-[11.5px] font-semibold text-muted-foreground">
                            (Removed)
                          </span>
                        ) : null}
                      </div>
                      {owner?.coverage ? (
                        <div className="mt-1 text-[11.5px] font-semibold text-slate-500">
                          {owner.coverage}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      <Pip
                        label={REFERRAL_STATUS_META[status].label}
                        tone={REFERRAL_STATUS_META[status].tone}
                        highContrast
                      />
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 align-middle text-[14px] font-bold text-slate-900">
                      {code.totalSignup ?? 0}
                      <div className="mt-1 text-[11.5px] font-semibold text-slate-500">
                        {code.approvedSignup ?? 0} Approved
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle text-[14px] font-medium text-slate-700">
                      {formatDate(code.validUntil)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle text-[14px] font-medium text-slate-700">
                      {formatDate(code.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      <div className="flex items-center  gap-1.5">
                        {isRevoked ? (
                          <CommonButton
                            label="Reactivate"
                            variant="outline"
                            size="xs"
                            className="h-8 rounded-md border-slate-200 bg-white px-3 text-[13px] font-bold text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.08)] hover:bg-slate-50"
                            onClick={() =>
                              setStatusChange({ code, status: 'active' })
                            }
                          />
                        ) : (
                          <CommonButton
                            label="Deactivate"
                            variant="outline"
                            size="xs"
                            className="h-8 rounded-md border-slate-200 bg-white px-3 text-[13px] font-bold text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.08)] hover:bg-slate-50"
                            onClick={() =>
                              setStatusChange({ code, status: 'revoked' })
                            }
                          />
                        )}
                        <button
                          type="button"
                          aria-label={`Edit ${code.code}`}
                          onClick={() => setEditingCode(code)}
                          className="flex h-8 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-[0_1px_3px_rgba(15,23,42,0.08)] transition-colors hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${code.code}`}
                          onClick={() => setDeletingCode(code)}
                          className="flex h-8 w-9 items-center justify-center rounded-md border border-red-200 bg-white text-red-500 transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <CommonEmptyState
                colSpan={REFERRAL_TABLE_HEADERS.length}
                title="No Referral Codes Yet"
                description="Generate One for a Salesperson to See it Here."
              />
            )}
          </CommonDataTable>
        )}
        {!isLoading ? (
          <CommonPagination
            currentPage={page}
            pageSize={pageSize}
            totalRows={total}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        ) : null}
      </motion.div>

      <AddTeamMemberDrawer
        open={addSalespersonOpen}
        onClose={() => setAddSalespersonOpen(false)}
        preset={SALESPERSON_PRESET}
      />

      <GenerateReferralDrawer
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        salesStaff={salesStaff}
        submitting={isGenerating}
        onGenerate={async (values) => {
          const success = await onGenerate(values);
          if (success) setGenerateOpen(false);
          return success;
        }}
      />

      <EditReferralDrawer
        open={!!editingCode}
        code={editingCode}
        salesStaff={salesStaff}
        submitting={isSaving}
        onClose={() => setEditingCode(null)}
        onSave={async (values) => {
          if (!editingCode) return false;
          const success = await onEdit(editingCode.id, values);
          if (success) setEditingCode(null);
          return success;
        }}
      />

      <CommonConfirmDialog
        open={!!statusChange}
        onOpenChange={(open) => !open && setStatusChange(null)}
        title={
          statusChange?.status === 'revoked'
            ? `Deactivate code ${statusChange.code.code}?`
            : `Reactivate code ${statusChange?.code.code}?`
        }
        description={
          statusChange?.status === 'revoked'
            ? 'New Signups Can No Longer Use this Code. You Can Reactivate it Anytime.'
            : 'This Code Becomes Usable at Signup Again.'
        }
        confirmLabel={
          statusChange?.status === 'revoked' ? 'Deactivate' : 'Reactivate'
        }
        loadingLabel={
          statusChange?.status === 'revoked' ? 'Deactivating…' : 'Reactivating…'
        }
        loading={isUpdatingStatus}
        variant={statusChange?.status === 'revoked' ? 'destructive' : 'default'}
        onConfirm={async () => {
          if (!statusChange) return;
          await onSetStatus(statusChange.code.id, statusChange.status);
          setStatusChange(null);
        }}
      />

      <CommonConfirmDialog
        open={!!deletingCode}
        onOpenChange={(open) => !open && setDeletingCode(null)}
        title={`Delete code ${deletingCode?.code}?`}
        description="This Removes it from the Referral Master. Only Possible If No Organisation has Redeemed it Yet."
        confirmLabel="Delete"
        loadingLabel="Deleting…"
        loading={isDeleting}
        variant="destructive"
        onConfirm={async () => {
          if (!deletingCode) return;
          await onDelete(deletingCode.id);
          setDeletingCode(null);
        }}
      />
    </div>
  );
}
