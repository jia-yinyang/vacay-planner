"use client";

import {
  GripVertical,
  Pencil,
  Trash2,
  Star,
  TrendingUp,
  Ruler,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  GitBranch,
  MapPin,
} from "lucide-react";
import { useState } from "react";
import {
  getCategoryStyle,
  getLinkLabel,
  sanitizeActivityTitle,
} from "../lib/categories";

export default function ActivityPill({
  activity,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) {
  const [trailExpanded, setTrailExpanded] = useState(false);
  const [alternatesExpanded, setAlternatesExpanded] = useState(false);

  const style = getCategoryStyle(activity.category);
  const trail = activity.allTrailsData;
  const linkUrl = activity.sourceUrl || activity.mapsLink;
  const alternates = activity.alternates || [];

  const cleanTitle = sanitizeActivityTitle(activity.title) || "Untitled";
  const rawAddress = (activity.address || "").trim();
  const isDuplicateAddress =
    rawAddress && rawAddress.toLowerCase() === cleanTitle.toLowerCase();
  const displayAddress = isDuplicateAddress ? "" : rawAddress;
  const displayDescription = (activity.activityTitle || "").trim();
  const displayNotes = (activity.notes || "").trim();

  const hasSecondLine = Boolean(
    displayAddress || displayDescription || displayNotes
  );

  return (
    <div
      draggable={Boolean(onDragStart)}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`pill-container group relative flex flex-col rounded-lg bg-surface border border-border
        transition-colors duration-150 hover:bg-surface-hover hover:border-border-strong ${
          onDragStart ? "cursor-grab active:cursor-grabbing" : ""
        }`}
    >
      {/* Compact 2-row horizontal layout */}
      <div className="flex items-start gap-3 px-4 py-3">
        {/* 6-dot drag handle */}
        {onDragStart && (
          <div
            className="mt-0.5 text-muted/40 group-hover:text-muted transition-colors cursor-grab shrink-0 no-print"
            title="Drag to reorder"
            aria-hidden="true"
          >
            <GripVertical size={14} />
          </div>
        )}

        {/* Main 2-line content */}
        <div className="flex-1 min-w-0">
          {/* Line 1: Category marker + Title + Inline External Link + Alternates Chip */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-border bg-background text-muted shrink-0"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: style.dot }}
                aria-hidden="true"
              />
              {style.label}
            </span>

            <h4 className="font-medium text-sm leading-snug text-foreground truncate max-w-full">
              {cleanTitle}
            </h4>

            {linkUrl && (
              <>
                <a
                  href={linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="no-print inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded
                    text-muted hover:text-foreground bg-background hover:bg-surface-hover
                    border border-border transition-colors"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>{getLinkLabel(linkUrl)}</span>
                </a>
                <span className="hidden print:inline text-[9px] opacity-70 break-all font-mono">
                  {linkUrl}
                </span>
              </>
            )}

            {alternates.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setAlternatesExpanded((prev) => !prev);
                }}
                aria-expanded={alternatesExpanded}
                className="no-print inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded
                  text-accent-text bg-accent/10 hover:bg-accent/15
                  border border-accent/25 transition-colors cursor-pointer"
              >
                <GitBranch size={10} className="shrink-0" />
                <span>
                  + {alternates.length} alternate
                  {alternates.length > 1 ? "s" : ""}
                </span>
                {alternatesExpanded ? (
                  <ChevronUp size={11} />
                ) : (
                  <ChevronDown size={11} />
                )}
              </button>
            )}
          </div>

          {/* Line 2: Muted Address · Description · Notes */}
          {hasSecondLine && (
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted leading-snug">
              {displayAddress && (
                <span className="truncate max-w-[360px]">{displayAddress}</span>
              )}
              {displayAddress && displayDescription && (
                <span aria-hidden="true" className="text-border-strong">
                  /
                </span>
              )}
              {displayDescription && (
                <span className="text-foreground/75 truncate max-w-[360px]">
                  {displayDescription}
                </span>
              )}
              {(displayAddress || displayDescription) && displayNotes && (
                <span aria-hidden="true" className="text-border-strong">
                  /
                </span>
              )}
              {displayNotes && (
                <span className="italic text-muted/85 truncate max-w-[320px]">
                  {displayNotes}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right controls: Trail expand + Hover Edit/Delete */}
        <div className="flex items-center gap-1 shrink-0 no-print">
          {trail && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTrailExpanded((prev) => !prev);
              }}
              aria-expanded={trailExpanded}
              title={trailExpanded ? "Hide trail metrics" : "Show trail metrics"}
              className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-background transition-colors cursor-pointer"
            >
              {trailExpanded ? (
                <ChevronUp size={14} />
              ) : (
                <ChevronDown size={14} />
              )}
            </button>
          )}

          {(onEdit || onDelete) && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              {onEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(activity);
                  }}
                  title="Edit activity"
                  aria-label={`Edit ${cleanTitle}`}
                  className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-background transition-colors cursor-pointer"
                >
                  <Pencil size={13} />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(activity.id);
                  }}
                  title="Delete activity"
                  aria-label={`Delete ${cleanTitle}`}
                  className="p-1.5 rounded-md text-muted hover:text-[#d995a3] hover:bg-[#c47a8a]/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Trail expanded details */}
      {trail && trailExpanded && (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-3 pt-2 border-t border-border animate-fade-in">
          {trail.difficulty && (
            <span
              className={`inline-flex items-center font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border ${
                trail.difficulty === "Hard"
                  ? "bg-[#c47a8a]/10 text-[#d995a3] border-[#c47a8a]/25"
                  : trail.difficulty === "Moderate"
                  ? "bg-[#d4a259]/10 text-[#e3bc82] border-[#d4a259]/25"
                  : "bg-[#6ca67c]/10 text-[#8ec49d] border-[#6ca67c]/25"
              }`}
            >
              {trail.difficulty}
            </span>
          )}

          {trail.distance && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted px-2 py-0.5 rounded border border-border bg-background">
              <Ruler size={11} />
              {trail.distance}
            </span>
          )}

          {trail.elevationGain && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted px-2 py-0.5 rounded border border-border bg-background">
              <TrendingUp size={11} />
              {trail.elevationGain}
            </span>
          )}

          {trail.rating && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted px-2 py-0.5 rounded border border-border bg-background">
              <Star size={11} />
              {trail.rating}
            </span>
          )}

          {trail.trailNotes && (
            <p className="w-full text-xs text-muted mt-1">{trail.trailNotes}</p>
          )}
        </div>
      )}

      {/* Collapsible Alternate Options (always shown in print) */}
      {alternates.length > 0 && (
        <div
          className={`${
            alternatesExpanded ? "flex" : "hidden print:flex"
          } flex-col gap-2 px-4 pb-3 pt-2 border-t border-border bg-background rounded-b-lg animate-fade-in`}
        >
          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted">
            <GitBranch size={10} />
            Alternate Options
          </span>
          <div className="flex flex-col gap-2 pl-3 border-l border-border">
            {alternates.map((alt, idx) => {
              const altTitle =
                sanitizeActivityTitle(alt.title) || "Untitled Option";
              const altAddr = (alt.address || "").trim();
              const showAltAddr =
                altAddr && altAddr.toLowerCase() !== altTitle.toLowerCase();

              return (
                <div
                  key={idx}
                  className="flex flex-col gap-1 py-2 px-3 rounded-md bg-surface border border-border text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {altTitle}
                    </span>
                    {alt.activityTitle && (
                      <span className="text-muted">/ {alt.activityTitle}</span>
                    )}
                    {alt.sourceUrl && (
                      <>
                        <a
                          href={alt.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="no-print inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded
                            text-muted hover:text-foreground bg-background hover:bg-surface-hover
                            border border-border transition-colors"
                        >
                          <ArrowUpRight size={10} />
                          <span>{getLinkLabel(alt.sourceUrl)}</span>
                        </a>
                        <span className="hidden print:inline text-[9px] opacity-70 break-all font-mono">
                          {alt.sourceUrl}
                        </span>
                      </>
                    )}
                  </div>

                  {showAltAddr && (
                    <div className="flex items-center gap-1 text-[11px] text-muted">
                      <MapPin size={10} className="shrink-0 opacity-70" />
                      <span className="truncate">{altAddr}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
