import type {
  CommonFilterChip,
  CommonFilterSection,
  CommonFilterValues,
} from '@/types/components/admin';

/** Number of fields with at least one selected value. */
export const countActiveFilters = (values: CommonFilterValues): number =>
  Object.values(values).filter((selected) => selected.length > 0).length;

/** Total selected values across every field. */
export const countSelectedValues = (values: CommonFilterValues): number =>
  Object.values(values).reduce((total, selected) => total + selected.length, 0);

/** True when the field has no selection or `candidate` is one of the selected values. */
export const matchesFilter = (
  values: CommonFilterValues,
  fieldId: string,
  candidate: string | undefined
): boolean => {
  const selected = values[fieldId];
  if (!selected || selected.length === 0) return true;
  return candidate !== undefined && selected.includes(candidate);
};

/** One removable chip per selected value, in panel order. */
export const buildFilterChips = (
  sections: readonly CommonFilterSection[],
  values: CommonFilterValues
): CommonFilterChip[] => {
  const seen = new Set<string>();
  return sections.flatMap((section) =>
    section.fields.flatMap((field) =>
      (values[field.id] ?? []).flatMap((value) => {
        const option = field.options.find((item) => item.value === value);
        const key = `${field.id}:${value}`;
        // List fields shared across sections hold one value — chip it once.
        if (!option || seen.has(key)) return [];
        seen.add(key);
        return [{ fieldId: field.id, value, label: option.label }];
      })
    )
  );
};

export const removeFilterValue = (
  values: CommonFilterValues,
  fieldId: string,
  value: string
): CommonFilterValues => ({
  ...values,
  [fieldId]: (values[fieldId] ?? []).filter((item) => item !== value),
});
