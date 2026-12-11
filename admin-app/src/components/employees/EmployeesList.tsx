'use client';

import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { Pencil, Trash2 } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import { CommonFilterBar } from '@/components/admin/ui/CommonFilterBar';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { Pip } from '@/components/admin/ui/Pip';
import { TableLoadingState } from '@/components/admin/ui/TableLoadingState';
import { LIST_TABLE_MIN_HEIGHT } from '@/data/common/admin-ui';
import {
  SALES_TYPE_LABELS,
  TEAM_FILTER_TABS,
  TEAM_MEMBER_LIST_COPY as COPY,
  TEAM_MEMBER_TABLE_COLUMN_WIDTHS,
  TEAM_MEMBER_TABLE_HEADERS,
  TEAM_ROLE_LABELS,
  getStaffRoleMeta,
} from '@/data/employees-data';
import { getOrderedRevealMotion } from '@/lib/animations';
import { cn } from '@/lib/utils';
import type { EmployeesListProps } from '@/types/components/employees';
import type { Staff } from '@/types/organisation';

const CELL_CLASSES = 'whitespace-nowrap px-4 py-4 align-middle';
const MUTED_DASH = <span className="text-[12px] text-muted-foreground">—</span>;

const initials = (name: string) =>
  name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2);

const memberTeam = (member: Staff) => member.team ?? member.role;

const isSales = (member: Staff) => memberTeam(member) === 'sales';

// Sales members show their side ("Shipper Sales"), everyone else their team.
const teamLabel = (member: Staff) => {
  const salesType = member.sales?.salesType;
  if (isSales(member) && salesType) return SALES_TYPE_LABELS[salesType];
  return getStaffRoleMeta(memberTeam(member)).label;
};

export function EmployeesList({
  staff,
  total,
  summary,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  teamFilter,
  onTeamFilterChange,
  search,
  onSearchChange,
  isLoading,
  onHire,
  onEdit,
  onDelete,
}: EmployeesListProps) {
  const allCount = Object.values(summary ?? {}).reduce(
    (sum, entry) => sum + (entry?.count ?? 0),
    0
  );
  const tabs = TEAM_FILTER_TABS.map((tab) => ({
    ...tab,
    count:
      tab.id === 'all'
        ? summary
          ? allCount
          : undefined
        : summary?.[tab.id]?.count,
  }));

  return (
    <div className="flex h-full min-h-0 flex-col gap-[18px]">
      <CommonFilterBar
        className="shrink-0"
        motionKey={`team-members-filters-${teamFilter}`}
        revealOrder={0}
      >
        <CommonTabs
          items={tabs}
          activeId={teamFilter}
          onSelect={onTeamFilterChange}
          className="max-w-full overflow-x-auto"
        />
        <CommonSearchInput
          value={search}
          onChange={onSearchChange}
          placeholder={COPY.search}
          className="ml-auto"
        />
      </CommonFilterBar>

      <motion.div
        key={`team-members-table-${teamFilter}`}
        {...getOrderedRevealMotion(1)}
        className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
        style={{ minHeight: LIST_TABLE_MIN_HEIGHT }}
      >
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <div>
            <h3 className="font-poppins text-[15px] font-bold">{COPY.title}</h3>
            <p className="text-[12px] text-muted-foreground">{COPY.subtitle}</p>
          </div>
          <CommonButton
            label={COPY.add}
            onClick={onHire}
            className="ml-auto bg-orange-600 hover:bg-orange-700"
          />
        </div>

        {isLoading ? (
          <TableLoadingState
            label={COPY.loading}
            className="flex-1 rounded-none border-0 shadow-none"
          />
        ) : (
          <CommonDataTable
            headers={TEAM_MEMBER_TABLE_HEADERS}
            columnWidths={TEAM_MEMBER_TABLE_COLUMN_WIDTHS}
            minWidth="w-full min-w-[1540px]"
            className="rounded-none border-0 shadow-none"
            fillHeight
          >
            {staff.length ? (
              staff.map((member) => {
                const roleMeta = getStaffRoleMeta(memberTeam(member));
                const status = member.status ?? 'active';
                return (
                  <tr
                    key={member.id}
                    className="border-b border-l-[3px] border-border border-l-transparent last:border-b-0 hover:border-l-primary hover:bg-muted/40"
                  >
                    <td className={CELL_CLASSES}>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                          {initials(member.fullName)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-semibold">
                            {member.fullName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={cn(CELL_CLASSES, 'text-[13px]')}>
                      {member.employeeId ?? MUTED_DASH}
                    </td>
                    <td className={CELL_CLASSES}>
                      <div className="flex items-center gap-1 text-[13px]">
                        <span>{member.phoneNumber}</span>
                        <CommonCopyButton
                          value={member.phoneNumber}
                          label="Phone Number"
                        />
                      </div>
                    </td>
                    <td className={CELL_CLASSES}>
                      <Pip
                        label={teamLabel(member)}
                        tone={roleMeta.pipTone}
                        highContrast
                      />
                    </td>
                    <td className={cn(CELL_CLASSES, 'text-[13px]')}>
                      {member.teamRole
                        ? TEAM_ROLE_LABELS[member.teamRole]
                        : MUTED_DASH}
                    </td>
                    <td className={cn(CELL_CLASSES, 'text-[13px]')}>
                      {member.reportsTo?.fullName ?? MUTED_DASH}
                    </td>
                    <td
                      className={cn(
                        CELL_CLASSES,
                        'text-[12.5px] text-muted-foreground'
                      )}
                    >
                      {isSales(member) ? COPY.mobileWebLabel : COPY.webLabel}
                    </td>
                    <td className={cn(CELL_CLASSES, 'text-[13px]')}>
                      {isSales(member)
                        ? COPY.signups(member.signupCount)
                        : MUTED_DASH}
                    </td>
                    <td className={CELL_CLASSES}>
                      <span className="flex items-center gap-1.5 text-[12.5px] font-medium">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-2 rounded-full',
                            status === 'active'
                              ? 'bg-success'
                              : 'bg-muted-foreground/40'
                          )}
                        />
                        {status === 'active' ? COPY.active : COPY.invited}
                      </span>
                    </td>
                    <td
                      className={cn(
                        CELL_CLASSES,
                        'text-[12.5px] text-muted-foreground'
                      )}
                    >
                      {member.lastActiveAt
                        ? format(new Date(member.lastActiveAt), 'd MMM, h:mm a')
                        : COPY.neverActive}
                    </td>
                    <td className={CELL_CLASSES}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={COPY.edit(member.fullName)}
                          onClick={() => onEdit(member)}
                          className="flex h-8 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-[0_1px_3px_rgba(15,23,42,0.08)] transition-colors hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={COPY.remove(member.fullName)}
                          onClick={() => onDelete(member)}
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
                colSpan={TEAM_MEMBER_TABLE_HEADERS.length}
                title={COPY.emptyTitle}
                description={COPY.emptyDescription}
              />
            )}
          </CommonDataTable>
        )}
        {!isLoading ? (
          <>
            <p className="border-t border-border px-4 pt-3 text-[12px] text-muted-foreground">
              {COPY.footnote}
            </p>
            <CommonPagination
              currentPage={page}
              pageSize={pageSize}
              totalRows={total}
              onPageChange={onPageChange}
              onPageSizeChange={onPageSizeChange}
            />
          </>
        ) : null}
      </motion.div>
    </div>
  );
}
