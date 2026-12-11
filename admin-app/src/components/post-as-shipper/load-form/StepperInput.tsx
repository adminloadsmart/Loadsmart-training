import { Label } from '@/components/admin/ui/Label';
import type { StepperInputProps } from '@/types/components/post-load-form';

/** "− value +" control (goods weight, truck count). */
export function StepperInput({
  id,
  label,
  value,
  min = 0,
  step = 1,
  placeholder,
  onChange,
}: StepperInputProps) {
  const adjust = (delta: number) => {
    const next = Math.max(min, (Number(value) || 0) + delta);
    onChange(String(next));
  };

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex h-11 items-center justify-between rounded-[10px] border border-[#CBD5E1] bg-white px-3.5">
        <button
          type="button"
          aria-label="Decrease"
          onClick={() => adjust(-step)}
          className="text-[18px] leading-none text-[#334155] hover:text-foreground"
        >
          −
        </button>
        <input
          id={id}
          type="number"
          min={min}
          step="any"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="w-14 bg-transparent text-center text-[14px] font-medium outline-none [appearance:textfield] placeholder:text-foreground [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <button
          type="button"
          aria-label="Increase"
          onClick={() => adjust(step)}
          className="text-[18px] leading-none text-[#334155] hover:text-foreground"
        >
          +
        </button>
      </div>
    </div>
  );
}
