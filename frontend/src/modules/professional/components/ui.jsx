export function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-white">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function Button({ children, variant = "primary", size = "md", className = "", ...props }) {
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-500 disabled:bg-indigo-900/60",
    secondary: "border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700",
    success: "bg-emerald-600 text-white hover:bg-emerald-500",
    danger: "border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25",
    ghost: "text-slate-300 hover:bg-slate-800 hover:text-white",
  };
  const sizes = {
    sm: "px-2.5 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
  };
  return (
    <button
      type={props.type || "button"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = "slate" }) {
  const tones = {
    slate: "border-slate-700 bg-slate-800 text-slate-300",
    indigo: "border-indigo-500/30 bg-indigo-500/15 text-indigo-300",
    emerald: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    amber: "border-amber-500/30 bg-amber-500/15 text-amber-300",
    rose: "border-rose-500/30 bg-rose-500/15 text-rose-300",
    sky: "border-sky-500/30 bg-sky-500/15 text-sky-300",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone] || tones.slate}`}>
      {children}
    </span>
  );
}

export function Field({ label, hint, required, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-slate-300">
        {label} {required && <span className="text-rose-400">*</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none ${className}`}
      {...props}
    />
  );
}

export function Select({ className = "", children, ...props }) {
  return (
    <select
      className={`w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className = "", ...props }) {
  return (
    <textarea
      className={`w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none ${className}`}
      rows={props.rows || 3}
      {...props}
    />
  );
}

export function LoadingState({ label = "Loading..." }) {
  return (
    <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/50 py-14 text-sm text-slate-400">
      <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      {label}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-10 text-center">
      <p className="text-sm font-medium text-slate-200">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Banner({ tone = "amber", title, children }) {
  const styles = {
    amber: "border-amber-500/30 bg-amber-500/10 text-amber-200",
    rose: "border-rose-500/30 bg-rose-500/10 text-rose-200",
    sky: "border-sky-500/30 bg-sky-500/10 text-sky-200",
    emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 text-xs ${styles[tone]}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={title ? "mt-1 opacity-90" : ""}>{children}</div>}
    </div>
  );
}

export function StatCard({ label, value, sublabel, accent = "text-white" }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-bold tracking-tight ${accent}`}>{value}</p>
      {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
    </div>
  );
}

export function ProgressBar({ value = 0 }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
      <div
        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function statusTone(status) {
  switch (status) {
    case "Verified Hire":
    case "Completed":
    case "active":
    case "verified":
      return "emerald";
    case "Accepted":
    case "Reviewed":
      return "sky";
    case "Requested":
    case "Submitted":
    case "unavailable":
      return "amber";
    case "Rejected":
    case "Cancelled":
    case "revoked":
    case "expired":
      return "rose";
    default:
      return "slate";
  }
}

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  const cls =
    toast.type === "error"
      ? "border-rose-500/40 bg-rose-950/95 text-rose-100"
      : "border-emerald-500/40 bg-emerald-950/95 text-emerald-100";
  return (
    <div className={`fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl ${cls}`}>
      <p className="flex-1">{toast.message}</p>
      <button type="button" onClick={onClose} className="text-xs opacity-70 hover:opacity-100">
        Dismiss
      </button>
    </div>
  );
}
