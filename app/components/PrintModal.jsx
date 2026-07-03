"use client";

import { useState } from "react";
import { X, Printer, Layout, Table, Type } from "lucide-react";

export default function PrintModal({ isOpen, onClose, onPrintConfirm, onExportDocx }) {
  const [layout, setLayout] = useState("regular");
  const [textSize, setTextSize] = useState("medium");
  const [hideLinks, setHideLinks] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onPrintConfirm(layout, textSize, hideLinks);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Box */}
      <div
        className="relative w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl
          overflow-hidden animate-scale-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Printer size={18} className="text-accent" />
            Print Configuration
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Layout Style Option */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-muted flex items-center gap-1.5">
              <Layout size={14} />
              Layout Style
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLayout("regular")}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-sm font-medium
                  transition-all duration-200 cursor-pointer ${
                    layout === "regular"
                      ? "bg-accent/15 border-accent text-accent shadow-[0_4px_12px_rgba(59,130,246,0.15)]"
                      : "bg-surface-hover text-muted border-border hover:border-accent/30"
                  }`}
              >
                <Layout size={20} />
                <span>Regular View</span>
              </button>

              <button
                type="button"
                onClick={() => setLayout("table")}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-sm font-medium
                  transition-all duration-200 cursor-pointer ${
                    layout === "table"
                      ? "bg-accent/15 border-accent text-accent shadow-[0_4px_12px_rgba(59,130,246,0.15)]"
                      : "bg-surface-hover text-muted border-border hover:border-accent/30"
                  }`}
              >
                <Table size={20} />
                <span>Table View</span>
              </button>
            </div>
            <p className="text-[11px] text-muted opacity-80">
              {layout === "regular"
                ? "Keeps the timeline design with flexible cards and colored icons."
                : "Formats the itinerary into a clean, space-saving table matrix ideal for printing."}
            </p>

            {layout === "table" && (
              <div className="flex items-center gap-2 mt-2 bg-surface-hover/50 p-2.5 rounded-xl border border-border/35">
                <input
                  type="checkbox"
                  id="hide-links"
                  checked={hideLinks}
                  onChange={(e) => setHideLinks(e.target.checked)}
                  className="rounded border-border text-accent focus:ring-accent w-4 h-4 cursor-pointer"
                />
                <label htmlFor="hide-links" className="text-xs text-muted cursor-pointer font-semibold select-none">
                  Remove links from table to reduce clutter
                </label>
              </div>
            )}
          </div>

          {/* Text Size Selector */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-muted flex items-center gap-1.5">
              <Type size={14} />
              Printed Text Size
            </label>
            <div className="flex gap-2">
              {["small", "medium", "large"].map((size) => {
                const isActive = textSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setTextSize(size)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border capitalize
                      transition-all duration-200 cursor-pointer ${
                        isActive
                          ? "bg-accent text-white border-accent shadow-[0_4px_12px_rgba(59,130,246,0.2)]"
                          : "bg-surface-hover text-muted border-border hover:border-accent/30"
                      }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted opacity-80">
              Adjusts the document scaling. Choose Small to fit more activities on a single sheet of paper.
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl font-semibold text-white bg-accent hover:bg-accent-hover
                  transition-all hover:shadow-[0_4px_20px_rgba(59,130,246,0.3)] cursor-pointer text-sm"
              >
                Print Itinerary
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportDocx?.(layout, hideLinks);
                  onClose();
                }}
                className="flex-1 py-2.5 rounded-xl font-semibold text-white bg-slate-600 hover:bg-slate-700
                  transition-all hover:shadow-[0_4px_20px_rgba(71,85,105,0.3)] cursor-pointer text-sm"
              >
                Export as DOCX
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl font-medium text-muted border border-border
                hover:bg-surface-hover transition-colors cursor-pointer text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
