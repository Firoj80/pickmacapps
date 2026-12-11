import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

export type InlineAlertVariant = "success" | "error" | "info" | "warning";

const VARIANT_STYLES: Record<InlineAlertVariant, { box: string; icon: typeof Info }> = {
  success: {
    box: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    icon: CheckCircle2,
  },
  error: {
    box: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
    icon: XCircle,
  },
  info: {
    box: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    icon: Info,
  },
  warning: {
    box: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    icon: AlertTriangle,
  },
};

export function InlineAlert({
  variant = "info",
  title,
  children,
  className = "",
}: {
  variant?: InlineAlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const styles = VARIANT_STYLES[variant];
  const Icon = styles.icon;
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-[13.5px] leading-relaxed shadow-xs ${styles.box} ${className}`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
