"use client";

import { Plus } from "lucide-react";

export default function DaySidebar({
  days,
  activeDay,
  onSelectDay,
  onAddDay,
  collaborators = [],
}) {
  return (
    <div className="w-full flex flex-col gap-1">
      <h3 className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted px-3 mb-2">
        Schedule
      </h3>

      {days.map((day, idx) => {
        const isActive = idx === activeDay;
        const actCount = day.activities?.length || 0;
        const dayCollabs = collaborators.filter((c) => c.activeDay === idx);
        const dayNum = String(idx + 1).padStart(2, "0");

        return (
          <button
            key={idx}
            id={`day-tab-${idx}`}
            onClick={() => onSelectDay(idx)}
            className={`group relative w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs
              border transition-colors duration-150 cursor-pointer ${
                isActive
                  ? "bg-surface-hover text-foreground border-border-strong font-medium"
                  : "text-muted border-transparent hover:text-foreground hover:bg-surface"
              }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-2 bottom-2 w-[2px] rounded-r bg-accent"
              />
            )}

            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`font-mono text-[11px] shrink-0 ${
                  isActive ? "text-accent-text" : "text-muted/70"
                }`}
              >
                {dayNum}
              </span>
              <span className="truncate">{day.label}</span>

              {dayCollabs.length > 0 && (
                <div className="flex items-center -space-x-1 ml-1 no-print shrink-0">
                  {dayCollabs.map((c) => (
                    <div
                      key={c.id}
                      title={c.name}
                      className="w-4 h-4 rounded-full border border-background flex items-center justify-center text-[7px] font-bold text-white cursor-default select-none"
                      style={{ backgroundColor: c.color }}
                    >
                      {c.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {day.date && (
                <span className="font-mono text-[10px] text-muted">
                  {new Date(day.date + "T00:00:00").toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              )}
              {actCount > 0 && (
                <span
                  className={`font-mono text-[10px] min-w-[18px] text-center px-1.5 py-0.5 rounded border ${
                    isActive
                      ? "bg-background text-foreground border-border-strong"
                      : "bg-surface text-muted border-border"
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
        className="mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs
          font-medium text-muted border border-dashed border-border hover:border-border-strong
          hover:text-foreground hover:bg-surface transition-colors duration-150 cursor-pointer"
      >
        <Plus size={13} />
        <span>Add Day</span>
      </button>
    </div>
  );
}
