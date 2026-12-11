'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

import { CommonConfirmDialog } from '@/components/admin/ui/CommonConfirmDialog';
import { AddTeamMemberDrawer } from '@/components/employees/AddTeamMemberDrawer';
import { EmployeesList } from '@/components/employees/EmployeesList';
import { EMPLOYEES_PAGE_SIZE } from '@/data/employees-data';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { getOrderedRevealMotion } from '@/lib/animations';
import {
  useDeleteStaffMutation,
  useGetStaffQuery,
  useGetStaffSummaryQuery,
} from '@/store/api/organisationsApi';
import type { Staff, StaffTeam } from '@/types/organisation';

export function EmployeesScreen() {
  const [teamFilter, setTeamFilter] = React.useState<StaffTeam | 'all'>('all');
  const [search, setSearch] = React.useState('');
  const [deletingEmployee, setDeletingEmployee] = React.useState<Staff | null>(
    null
  );
  const [addOpen, setAddOpen] = React.useState(false);
  const [editingMember, setEditingMember] = React.useState<Staff | null>(null);
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(EMPLOYEES_PAGE_SIZE);

  // A new tab or search starts again from page 1.
  const resetKey = `${teamFilter}|${debouncedSearch}`;
  const [prevResetKey, setPrevResetKey] = React.useState(resetKey);
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    if (page !== 1) setPage(1);
  }

  // One server-side page for the active role tab; the role cards come from the summary
  // endpoint, so neither is capped at a single page of staff.
  const { data, isFetching } = useGetStaffQuery({
    page,
    limit: pageSize,
    search: debouncedSearch || undefined,
    team: teamFilter === 'all' ? undefined : teamFilter,
  });
  const { data: summary } = useGetStaffSummaryQuery();
  const [deleteStaff, { isLoading: isDeleting }] = useDeleteStaffMutation();

  // Each distinct search term is its own RTK Query cache entry, so `data`
  // goes back to undefined the instant it changes — without this, every
  // keystroke would flash the list to empty/loading while the debounced
  // search refetches. Keep showing the last successful page until the new
  // one lands instead (React's documented pattern for adjusting state
  // during render, not a ref, so it plays nice with the compiler).
  const [lastData, setLastData] = React.useState(data);
  if (data && data !== lastData) setLastData(data);
  const resolvedData = data ?? lastData;
  const isLoading = isFetching && !lastData;

  // The backend only returns the four hireable roles (never the platform admin's own account).
  const staff = resolvedData?.items ?? [];
  // Deleting the last employee on a later page would leave it empty — step back one.
  if (data && staff.length === 0 && page > 1) setPage(page - 1);

  const handleHire = () => setAddOpen(true);
  const handleEdit = (employee: Staff) => setEditingMember(employee);

  const handleDeleteConfirm = async () => {
    if (!deletingEmployee) return;
    try {
      await deleteStaff({ userId: deletingEmployee.id }).unwrap();
      toast.success('Employee removed', {
        description: `${deletingEmployee.fullName} is no longer listed in the employee roster.`,
      });
      setDeletingEmployee(null);
    } catch (error) {
      toast.error('Could not remove employee', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <motion.div
        key="employees-list"
        className="flex h-full min-h-0 flex-col"
        {...getOrderedRevealMotion(0)}
      >
        <EmployeesList
          staff={staff}
          total={resolvedData?.total ?? 0}
          summary={summary}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          teamFilter={teamFilter}
          onTeamFilterChange={setTeamFilter}
          search={search}
          onSearchChange={setSearch}
          isLoading={isLoading}
          onHire={handleHire}
          onEdit={handleEdit}
          onDelete={setDeletingEmployee}
        />
      </motion.div>

      <AddTeamMemberDrawer
        open={addOpen || !!editingMember}
        member={editingMember}
        onClose={() => {
          setAddOpen(false);
          setEditingMember(null);
        }}
      />

      <CommonConfirmDialog
        open={!!deletingEmployee}
        onOpenChange={(open) => !open && setDeletingEmployee(null)}
        title={`Delete ${deletingEmployee?.fullName}?`}
        description="This Removes Them from the Employees Roster. This Can't Be Undone."
        confirmLabel="Delete"
        loadingLabel="Deleting…"
        loading={isDeleting}
        variant="destructive"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
