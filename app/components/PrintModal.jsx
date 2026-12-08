"use client";

import { useState, useEffect } from "react";
import { X, Printer, Layout, Table, Type, Link2, FileDown } from "lucide-react";

export default function PrintModal({
  isOpen,
  onClose,
  onPrintConfirm,
  onExportDocx,
}) {
  const [layout, setLayout] = useState("regular");
  const [textSize, setTextSize] = useState("medium");
  const [includeLinks, setIncludeLinks] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onPrintConfirm(layout, textSize, !includeLinks);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
    >
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />

      <div className="relative w-full max-w-md bg-surface border border-border rounded-lg shadow-xl overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2
            id="print-modal-title"
            className="font-display text-lg font-medium text-foreground flex items-center gap-2"
          >
            <Printer size={16} className="text-accent-text" />
            <span>Print & Export</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Layout Style Option */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted flex items-center gap-1.5">
              <Layout size={13} />
              <span>Layout Style</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLayout("regular")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border text-xs font-medium
                  transition-colors cursor-pointer ${
                    layout === "regular"
                      ? "bg-accent/15 border-accent text-accent-text"
                      : "bg-background text-muted border-border hover:text-foreground hover:border-border-strong"
                  }`}
              >
                <Layout size={18} />
                <span>Regular View</span>
              </button>

              <button
                type="button"
                onClick={() => setLayout("table")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border text-xs font-medium
                  transition-colors cursor-pointer ${
                    layout === "table"
                      ? "bg-accent/15 border-accent text-accent-text"
                      : "bg-background text-muted border-border hover:text-foreground hover:border-border-strong"
                  }`}
              >
                <Table size={18} />
                <span>Table View</span>
              </button>
            </div>
            <p className="text-[11px] text-muted">
              {layout === "regular"
                ? "Keeps the timeline structure with activity cards."
                : "Formats the itinerary into a structured table for printing."}
            </p>
          </div>

          {/* Include Links Toggle */}
          <label
            htmlFor="include-links-toggle"
            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-background border border-border cursor-pointer select-none"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <Link2 size={14} className="text-muted" />
              <span>Include links</span>
            </div>
            <input
              type="checkbox"
              id="include-links-toggle"
              checked={includeLinks}
              onChange={(e) => setIncludeLinks(e.target.checked)}
              className="rounded border-border w-4 h-4 cursor-pointer"
            />
          </label>

          {/* Text Size Selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted flex items-center gap-1.5">
              <Type size={13} />
              <span>Printed Text Size</span>
            </label>
            <div className="flex gap-2">
              {["small", "medium", "large"].map((size) => {
                const isActive = textSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setTextSize(size)}
                    className={`flex-1 py-2 rounded-lg text-xs font-medium border capitalize
                      transition-colors cursor-pointer ${
                        isActive
                          ? "bg-accent text-[#0e0e0d] font-semibold border-accent"
                          : "bg-background text-muted border-border hover:text-foreground hover:border-border-strong"
                      }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted">
              Adjusts print scaling. Choose Small to fit more stops per page.
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-3 border-t border-border">
            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-semibold text-[#0e0e0d]
                  bg-accent hover:bg-accent-hover active:scale-[0.99] transition-colors cursor-pointer text-xs"
              >
                <Printer size={14} />
                <span>Print Itinerary</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportDocx?.(layout, !includeLinks);
                  onClose();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-semibold text-foreground
                  bg-surface-hover hover:bg-background border border-border-strong transition-colors cursor-pointer text-xs"
              >
                <FileDown size={14} />
                <span>Export as DOCX</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 rounded-lg font-medium text-muted border border-border
                hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
