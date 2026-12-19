export function Card({ children, className = "" }) {
  return (
    <div className={`rounded-lg border border-[#D9DDE3] bg-white p-5 ${className}`}>
      {children}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[#191919]">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-[#666666]">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function Button({ children, variant = "primary", size = "md", className = "", ...props }) {
  const variants = {
    primary: "bg-[#0A66C2] text-white hover:bg-[#004182] disabled:bg-[#0A66C2]/50",
    secondary: "border border-[#D9DDE3] bg-white text-[#191919] hover:bg-[#F3F2EF]",
    success: "bg-[#188038] text-white hover:bg-[#13652C]",
    danger: "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
    ghost: "text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
  };
  return (
    <button
      type={props.type || "button"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = "slate" }) {
  const tones = {
    slate: "border-[#D9DDE3] bg-[#F8F9FA] text-[#666666]",
    indigo: "border-[#0A66C2]/25 bg-[#E8F3FF] text-[#0A66C2]",
    emerald: "border-[#188038]/25 bg-[#E6F4EA] text-[#188038]",
    amber: "border-[#B7791F]/25 bg-[#FEF7E0] text-[#B7791F]",
    rose: "border-red-200 bg-red-50 text-red-700",
    sky: "border-[#0A66C2]/25 bg-[#E8F3FF] text-[#004182]",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone] || tones.slate}`}>
      {children}
    </span>
  );
}

export function Field({ label, hint, required, children }) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-semibold text-[#191919]">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-[#666666]">{hint}</span>}
    </label>
  );
}

export function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full rounded-md border border-[#D9DDE3] bg-white px-3 py-2 text-sm text-[#191919] placeholder-[#666666]/70 focus:border-[#0A66C2] focus:outline-none ${className}`}
      {...props}
    />
  );
}

export function Select({ className = "", children, ...props }) {
  return (
    <select
      className={`w-full rounded-md border border-[#D9DDE3] bg-white px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className = "", ...props }) {
  return (
    <textarea
      className={`w-full rounded-md border border-[#D9DDE3] bg-white px-3 py-2 text-sm text-[#191919] placeholder-[#666666]/70 focus:border-[#0A66C2] focus:outline-none ${className}`}
      rows={props.rows || 3}
      {...props}
    />
  );
}

export function LoadingState({ label = "Loading..." }) {
  return (
    <div className="flex items-center justify-center rounded-lg border border-[#D9DDE3] bg-white py-14 text-sm text-[#666666]">
      <span className="mr-3 h-4 w-4 animate-spin rounded-full border-2 border-[#0A66C2] border-t-transparent" />
      {label}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-lg border border-dashed border-[#D9DDE3] bg-[#F8F9FA] px-6 py-10 text-center">
      <p className="text-sm font-semibold text-[#191919]">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-xs text-[#666666]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Banner({ tone = "amber", title, children }) {
  const styles = {
    amber: "border-[#B7791F]/30 bg-[#FEF7E0] text-[#7A5214]",
    rose: "border-red-200 bg-red-50 text-red-800",
    sky: "border-[#0A66C2]/25 bg-[#E8F3FF] text-[#191919]",
    emerald: "border-[#188038]/25 bg-[#E6F4EA] text-[#13652C]",
  };
  return (
    <div className={`rounded-md border px-4 py-3 text-xs ${styles[tone]}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={title ? "mt-1 opacity-90" : ""}>{children}</div>}
    </div>
  );
}

export function StatCard({ label, value, sublabel, accent = "text-[#191919]" }) {
  return (
    <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
      <p className="text-xs font-medium text-[#666666]">{label}</p>
      <p className={`mt-1.5 text-2xl font-bold tracking-tight ${accent}`}>{value}</p>
      {sublabel && <p className="mt-1 text-xs text-[#666666]">{sublabel}</p>}
    </div>
  );
}

export function ProgressBar({ value = 0 }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8ECEF]">
      <div
        className="h-full rounded-full bg-[#0A66C2] transition-all duration-300"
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
      ? "border-red-300 bg-red-50 text-red-900"
      : "border-[#188038]/40 bg-[#E6F4EA] text-[#13652C]";
  return (
    <div className={`fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-md ${cls}`}>
      <p className="flex-1">{toast.message}</p>
      <button type="button" onClick={onClose} className="text-xs underline opacity-80 hover:opacity-100">
        Dismiss
      </button>
    </div>
  );
}
