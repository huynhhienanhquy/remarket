import { forwardRef, useId } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";

const CONTROL =
  "h-[18px] w-[18px] shrink-0 cursor-pointer border border-input-line accent-brand disabled:cursor-not-allowed";

const WRAPPER =
  "flex min-h-touch items-center gap-2.5 cursor-pointer has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60";

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  description?: ReactNode;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, description, className, disabled, ...rest },
  ref,
) {
  return (
    <label className={[WRAPPER, className ?? ""].join(" ")}>
      <input
        type="radio"
        ref={ref}
        disabled={disabled}
        className={[CONTROL, "rounded-full"].join(" ")}
        {...rest}
      />
      <span className="min-w-0">
        <span className="t-label text-ink">{label}</span>
        {description && <span className="mt-0.5 block t-meta text-muted">{description}</span>}
      </span>
    </label>
  );
});

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> {
  label: ReactNode;
  indeterminate?: boolean;
}

export function Checkbox({ label, indeterminate = false, className, ...props }: CheckboxProps) {
  return (
    <label className={`${WRAPPER} ${className ?? ""}`}>
      <input
        {...props}
        ref={(input) => { if (input) input.indeterminate = indeterminate; }}
        type="checkbox"
        className={CONTROL}
      />
      <span>{label}</span>
    </label>
  );
}

interface SwitchProps extends Omit<CheckboxProps, "indeterminate"> {
  label: string;
  description?: string;
}

export function Switch({ label, description, className, ...props }: SwitchProps) {
  const id = useId();
  return (
    <label className={`rm-switch flex min-h-touch cursor-pointer items-center justify-between gap-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 ${className ?? ""}`}>
      <span>
        <strong id={id} className="block font-semibold">{label}</strong>
        {description && <small className="block t-meta text-muted" id={`${id}-description`}>{description}</small>}
      </span>
      <input
        {...props}
        type="checkbox"
        role="switch"
        aria-labelledby={id}
        aria-describedby={description ? `${id}-description` : undefined}
        className="rm-switch-control"
      />
    </label>
  );
}
