"use client";

import { useState } from "react";
import { ArrowRight, Pencil, Trash2, Download } from "lucide-react";

export default function TripCard({ trip, onClick, onEdit, onDelete, onExport }) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const accent = trip.coverColor || "#d97745";
  const dayCount = trip.dayCount || 0;
  const actCount = trip.activityCount || 0;
  const dayPadded = String(dayCount).padStart(2, "0");
  const actPadded = String(actCount).padStart(2, "0");

  const handleCardKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleCardKeyDown}
      id={`trip-card-${trip.id}`}
      className="group relative w-full text-left rounded-lg bg-surface border border-border
        p-6 flex flex-col justify-between gap-4 transition-colors duration-150
        hover:bg-surface-hover hover:border-border-strong cursor-pointer
        focus:outline-none focus:ring-2 focus:ring-accent/50"
    >
      {/* Top Meta Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: accent }}
            aria-hidden="true"
          />

          {(trip.startDate || trip.endDate) && (
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
            </span>
          )}

          {trip.tag && (
            <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-border bg-background text-foreground/80">
              {trip.tag}
            </span>
          )}
        </div>

        {/* Hover Actions */}
        <div
          className="flex items-center gap-1 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {confirmDelete ? (
            <div className="flex items-center gap-1 animate-scale-in">
              <button
                type="button"
                onClick={() => onDelete?.(trip.id)}
                className="px-2 py-1 rounded text-[11px] font-semibold text-[#0e0e0d] bg-[#c47a8a] hover:bg-[#d18a99] transition-colors cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded text-[11px] font-medium text-muted border border-border hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              {onExport && (
                <button
                  type="button"
                  onClick={() => onExport(trip)}
                  title="Export JSON"
                  aria-label={`Export ${trip.title} as JSON`}
                  className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-background transition-colors cursor-pointer"
                >
                  <Download size={13} />
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(trip)}
                  title="Edit itinerary"
                  aria-label={`Edit ${trip.title}`}
                  className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-background transition-colors cursor-pointer"
                >
                  <Pencil size={13} />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  title="Delete itinerary"
                  aria-label={`Delete ${trip.title}`}
                  className="p-1.5 rounded-md text-muted hover:text-[#d995a3] hover:bg-[#c47a8a]/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Editorial Title & Destination */}
      <div className="min-w-0">
        <h3 className="font-display text-xl font-medium tracking-tight text-foreground group-hover:text-accent-text transition-colors truncate">
          {trip.title || "Untitled Itinerary"}
        </h3>
        <p className="mt-1 text-xs text-muted truncate">
          {trip.destination || "No destination set"}
        </p>
      </div>

      {/* Bottom Stats Row */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <div className="font-mono text-[11px] uppercase tracking-wider text-muted flex items-center gap-2">
          <span className="text-foreground/85">
            {dayPadded} {dayCount === 1 ? "Day" : "Days"}
          </span>
          <span aria-hidden="true" className="text-border-strong">/</span>
          <span>
            {actPadded} {actCount === 1 ? "Stop" : "Stops"}
          </span>
        </div>

        <ArrowRight
          size={14}
          className="text-muted group-hover:text-foreground group-hover:translate-x-0.5 transition-all"
        />
      </div>
    </div>
  );
}
