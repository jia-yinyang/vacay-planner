"use client";

import { useState, useRef } from "react";
import { MapPinned, Plus } from "lucide-react";
import ActivityPill from "./ActivityPill";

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
      <div className="flex-1 flex flex-col items-center justify-center text-center py-16 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-surface flex items-center justify-center mb-4">
          <MapPinned size={28} className="text-muted" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-1">
          No activities yet
        </h3>
        <p className="text-sm text-muted mb-6 max-w-xs">
          Start building your {dayLabel || "day"} by adding hotels, restaurants, trails,
          or points of interest.
        </p>
        <button
          onClick={onAddClick}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-white
            bg-accent hover:bg-accent-hover transition-all hover:shadow-[0_4px_20px_rgba(99,102,241,0.3)]"
        >
          <Plus size={16} />
          Add Activity
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col gap-2.5 stagger-children">
      {activities.map((activity, idx) => (
        <div
          key={activity.id}
          className={overIdx === idx ? "drag-over" : ""}
        >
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
      ))}
    </div>
  );
}
