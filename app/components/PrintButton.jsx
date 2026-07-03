"use client";

import { Printer } from "lucide-react";

export default function PrintButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      id="print-btn"
      className="no-print flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium
        text-muted border border-border hover:text-foreground hover:border-accent/30
        hover:bg-surface-hover transition-all"
      title="Print Itinerary"
    >
      <Printer size={15} />
      <span className="hidden sm:inline">Print</span>
    </button>
  );
}
