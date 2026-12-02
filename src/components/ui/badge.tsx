import type { HTMLAttributes } from "react";

type BadgeVariant = "default" | "outline" | "subtle" | "info";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-slate-900 text-white border-transparent",
  outline: "bg-white text-slate-700 border-slate-200",
  subtle: "bg-slate-100 text-slate-700 border-transparent",
  info: "bg-blue-50 text-blue-700 border-blue-200",
};

export function Badge({
  variant = "subtle",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
