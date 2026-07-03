"use client";

import { Plus, CalendarDays } from "lucide-react";

export default function DaySidebar({
  days,
  activeDay,
  onSelectDay,
  onAddDay,
  tripColor,
  collaborators = [],
}) {
  return (
    <div className="w-full flex flex-col gap-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted px-3 mb-1">
        Itinerary
      </h3>

      {days.map((day, idx) => {
        const isActive = idx === activeDay;
        const actCount = day.activities?.length || 0;

        return (
          <button
            key={idx}
            id={`day-tab-${idx}`}
            onClick={() => onSelectDay(idx)}
            className={`group w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium
              transition-all duration-200 ${
                isActive
                  ? "text-white shadow-md"
                  : "text-muted hover:text-foreground hover:bg-surface-hover"
              }`}
            style={
              isActive
                ? {
                    background: `linear-gradient(135deg, ${tripColor || "#6366f1"}, ${tripColor || "#6366f1"}99)`,
                  }
                : undefined
            }
          >
            <div className="flex items-center gap-2">
              <CalendarDays size={14} className={isActive ? "text-white/80" : ""} />
              <span>{day.label}</span>
              {collaborators.filter((c) => c.activeDay === idx).length > 0 && (
                <div className="flex items-center -space-x-1 ml-1 no-print">
                  {collaborators
                    .filter((c) => c.activeDay === idx)
                    .map((c) => (
                      <div
                        key={c.id}
                        title={c.name}
                        className="w-4.5 h-4.5 rounded-full border border-background flex items-center justify-center text-[7px] font-bold text-white transition-all cursor-default select-none shadow-sm animate-scale-in"
                        style={{ backgroundColor: c.color }}
                      >
                        {c.name.split(" ").map((n) => n[0]).join("")}
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {day.date && (
                <span
                  className={`text-xs ${
                    isActive ? "text-white/60" : "text-muted/60"
                  }`}
                >
                  {new Date(day.date + "T00:00:00").toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              )}
              {actCount > 0 && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-accent/10 text-accent"
                  }`}
                >
                  {actCount}
                </span>
              )}
            </div>
          </button>
        );
      })}

      {/* Add Day button */}
      <button
        onClick={onAddDay}
        id="add-day-btn"
        className="mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm
          font-medium text-muted border border-dashed border-border hover:border-accent/40
          hover:text-accent hover:bg-accent/5 transition-all duration-200"
      >
        <Plus size={14} />
        Add Day
      </button>
    </div>
  );
}
