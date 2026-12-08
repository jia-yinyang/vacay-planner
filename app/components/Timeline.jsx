"use client";

import { useState, useRef } from "react";
import { MapPinned, Plus } from "lucide-react";
import ActivityPill from "./ActivityPill";
import { formatTimeDisplay } from "../lib/categories";

export default function Timeline({
  activities,
  onEdit,
  onDelete,
  onReorder,
  onAddClick,
  dayLabel,
}) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const dragNode = useRef(null);

  const handleDragStart = (e, idx) => {
    setDragIdx(idx);
    dragNode.current = e.target;
    e.target.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    setOverIdx(idx);
  };

  const handleDrop = (e, idx) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;

    const reordered = [...activities];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(idx, 0, moved);
    onReorder(reordered.map((a) => a.id));

    setDragIdx(null);
    setOverIdx(null);
  };

  const handleDragEnd = (e) => {
    e.target.classList.remove("dragging");
    setDragIdx(null);
    setOverIdx(null);
  };

  if (!activities || activities.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-start justify-center py-12 px-8 rounded-lg bg-surface border border-border max-w-lg">
        <MapPinned size={22} className="text-muted mb-3" />
        <h3 className="font-display text-xl font-medium text-foreground mb-1">
          No activities planned
        </h3>
        <p className="text-xs text-muted mb-5">
          Add stays, dining, trails, or stops for {dayLabel || "this day"}.
        </p>
        <button
          onClick={onAddClick}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-[#0e0e0d]
            bg-accent hover:bg-accent-hover active:scale-[0.99] transition-colors cursor-pointer"
        >
          <Plus size={14} />
          <span>Add Activity</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {activities.map((activity, idx) => {
        const hasTime = Boolean(activity.timeStart);
        const timeLabel = hasTime
          ? formatTimeDisplay(activity.timeStart)
          : "FLEXIBLE";
        const timeEndLabel = activity.timeEnd
          ? formatTimeDisplay(activity.timeEnd)
          : "";

        return (
          <div
            key={activity.id}
            className={`relative flex items-stretch gap-4 ${
              overIdx === idx ? "drag-over" : ""
            }`}
          >
            {/* Left time column pinned to the timeline spine */}
            <div className="w-20 sm:w-24 shrink-0 pt-3 text-right pr-1">
              <div
                className={`font-mono text-[11px] leading-tight ${
                  hasTime ? "text-foreground/90" : "text-muted/75"
                }`}
              >
                {timeLabel}
              </div>
              {timeEndLabel && (
                <div className="font-mono text-[10px] text-muted/70 leading-tight mt-1">
                  {timeEndLabel}
                </div>
              )}
            </div>

            {/* Vertical connecting spine + node */}
            <div className="relative flex flex-col items-center shrink-0">
              <div
                aria-hidden="true"
                className={`mt-4 w-1.5 h-1.5 rounded-full z-10 shrink-0 ${
                  hasTime ? "bg-accent" : "bg-border-strong"
                }`}
              />
              {idx < activities.length - 1 && (
                <div
                  aria-hidden="true"
                  className="w-px flex-1 border-l border-border my-1"
                />
              )}
            </div>

            {/* Card slot */}
            <div className="flex-1 min-w-0 pb-3">
              <ActivityPill
                activity={activity}
                onEdit={onEdit}
                onDelete={onDelete}
                onDragStart={(e) => handleDragStart(e, idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDrop={(e) => handleDrop(e, idx)}
                onDragEnd={handleDragEnd}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
