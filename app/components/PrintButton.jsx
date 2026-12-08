"use client";

import { Printer } from "lucide-react";

export default function PrintButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      id="print-btn"
      className="no-print flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium
        text-muted border border-border bg-surface hover:text-foreground hover:border-border-strong
        hover:bg-surface-hover transition-colors cursor-pointer"
      title="Print & Export Configuration"
    >
      <Printer size={14} />
      <span className="hidden sm:inline">Print</span>
    </button>
  );
}
