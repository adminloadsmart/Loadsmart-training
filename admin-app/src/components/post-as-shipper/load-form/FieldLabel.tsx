import { Label } from '@/components/admin/ui/Label';

export function FieldLabel({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <Label className="flex items-center gap-1">
      {children}
      {required ? (
        <span className="font-bold text-destructive" aria-hidden="true">
          *
        </span>
      ) : null}
    </Label>
  );
}
