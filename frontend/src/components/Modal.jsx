import { useState } from "react";
import { X } from "lucide-react";

/**
 * Reusable accessible modal dialog using Credentia's clean flat design system.
 */
export default function Modal({ open, onClose, title, children, maxWidth = "max-w-lg" }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-lg border border-[#D9DDE3] bg-white shadow-sm`}>
        <div className="flex items-center justify-between border-b border-[#D9DDE3] px-5 py-3.5">
          <h2 className="text-base font-semibold text-[#191919]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
