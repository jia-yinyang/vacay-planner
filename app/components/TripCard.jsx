"use client";

import { MapPin, Calendar, ChevronRight, Layers } from "lucide-react";

export default function TripCard({ trip, onClick }) {
  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <button
      onClick={onClick}
      id={`trip-card-${trip.id}`}
      className="group relative w-full text-left rounded-2xl overflow-hidden
        bg-surface border border-border transition-all duration-300
        hover:bg-surface-hover hover:border-accent/30 hover:-translate-y-1
        hover:shadow-[0_8px_30px_rgba(99,102,241,0.12)]
        focus:outline-none focus:ring-2 focus:ring-accent/50"
    >
      {/* Gradient accent strip */}
      <div
        className="h-2 w-full"
        style={{
          background: `linear-gradient(135deg, ${trip.coverColor || "#6366f1"}, ${trip.coverColor || "#6366f1"}88, ${trip.coverColor || "#6366f1"}44)`,
        }}
      />

      <div className="p-5">
        {/* Title */}
        <h3 className="text-lg font-semibold text-foreground mb-1 group-hover:text-accent transition-colors">
          {trip.title || "Untitled Trip"}
        </h3>

        {/* Destination */}
        {trip.destination && (
          <div className="flex items-center gap-1.5 text-muted text-sm mb-3">
            <MapPin size={14} />
            <span>{trip.destination}</span>
          </div>
        )}

        {/* Dates */}
        <div className="flex items-center gap-1.5 text-muted text-sm mb-4">
          <Calendar size={14} />
          <span>
            {formatDate(trip.startDate)} — {formatDate(trip.endDate)}
          </span>
        </div>

        {/* Stats row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-accent/10 text-accent">
              <Layers size={12} />
              {trip.dayCount || 0} days
            </span>
            <span className="text-xs text-muted">
              {trip.activityCount || 0} activities
            </span>
          </div>

          <ChevronRight
            size={18}
            className="text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all"
          />
        </div>
      </div>
    </button>
  );
}
