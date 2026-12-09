import {
  forwardRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import {
  Check,
  ChevronRight,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    className,
    variant = "primary",
    size = "md",
    icon: Icon,
    loading,
    fullWidth,
    disabled,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "button",
        `button-${variant}`,
        `button-${size}`,
        fullWidth && "button-full",
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <LoaderCircle size={16} className="spin" aria-hidden="true" />
      ) : (
        Icon && <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" />
      )}
      <span>{children}</span>
    </button>
  );
});

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  size?: number;
  variant?: "ghost" | "outline" | "solid";
};

export function IconButton({
  icon: Icon,
  label,
  className,
  size = 16,
  variant = "ghost",
  ...props
}: IconButtonProps) {
  return (
    <button
      className={cn("icon-button", `icon-button-${variant}`, className)}
      type="button"
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon size={size} aria-hidden="true" />
    </button>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
  optional,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
  optional?: boolean;
}) {
  return (
    <div className={cn("field", className)}>
      <div className="field-label-row">
        <label className="field-label" htmlFor={htmlFor}>
          {label}
        </label>
        {optional && <span className="field-optional">Optional</span>}
      </div>
      {children}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export const TextInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function TextInput({ className, ...props }, ref) {
  return <input ref={ref} className={cn("input", className)} {...props} />;
});

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function TextArea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn("input textarea", className)} {...props} />;
});

type SelectOption = { value: string; label: string };

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: SelectOption[];
  }
>(function Select({ options, className, ...props }, ref) {
  return (
    <div className="select-wrap">
      <select ref={ref} className={cn("input select", className)} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronRight size={15} className="select-chevron" aria-hidden="true" />
    </div>
  );
});

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
  hint,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  hint?: string;
  disabled?: boolean;
}) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className={cn("slider-field", disabled && "is-disabled")}>
      <div className="slider-label-row">
        <label className="field-label">{label}</label>
        <span className="slider-value">
          {formatValue ? formatValue(value) : value}
        </span>
      </div>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--range-progress": `${percent}%` } as CSSProperties}
        aria-label={label}
      />
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string; icon?: LucideIcon }>;
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => {
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            className={cn("segment", value === option.value && "is-active")}
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
          >
            {Icon && <Icon size={14} aria-hidden="true" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="toggle-row">
      <span>
        <span className="field-label">{label}</span>
        {hint && <span className="field-hint block">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={cn("toggle", checked && "is-on")}
        onClick={() => onChange(!checked)}
        aria-label={label}
      >
        <span className="toggle-thumb">
          {checked && <Check size={10} strokeWidth={3} />}
        </span>
      </button>
    </label>
  );
}

export function Progress({
  value,
  label,
}: {
  value?: number;
  label?: string;
}) {
  return (
    <div className="progress-wrap">
      <div className="progress-meta">
        <span>{label ?? "Processing…"}</span>
        {typeof value === "number" && <span>{Math.round(value)}%</span>}
      </div>
      <div
        className={cn("progress-track", typeof value !== "number" && "is-indeterminate")}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <span
          className="progress-fill"
          style={typeof value === "number" ? { width: `${value}%` } : undefined}
        />
      </div>
    </div>
  );
}

export function Alert({
  children,
  tone = "info",
  icon: Icon,
}: {
  children: ReactNode;
  tone?: "info" | "error" | "success";
  icon?: LucideIcon;
}) {
  return (
    <div className={cn("alert", `alert-${tone}`)} role="status">
      {Icon && <Icon size={16} className="alert-icon" aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}
