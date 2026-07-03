"use client";

import {
  Hotel,
  UtensilsCrossed,
  MapPin,
  TreePine,
  Clock,
  GripVertical,
  Pencil,
  Trash2,
  Star,
  TrendingUp,
  Ruler,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Compass,
} from "lucide-react";
import { useState } from "react";

const CATEGORY_CONFIG = {
  Hotel: {
    icon: Hotel,
    emoji: "🛏️",
    bg: "bg-pill-hotel",
    text: "text-pill-hotel-text",
    border: "border-pill-hotel-border",
    label: "Hotel",
  },
  Restaurant: {
    icon: UtensilsCrossed,
    emoji: "🍕",
    bg: "bg-pill-restaurant",
    text: "text-pill-restaurant-text",
    border: "border-pill-restaurant-border",
    label: "Restaurant",
  },
  POI: {
    icon: MapPin,
    emoji: "📍",
    bg: "bg-pill-poi",
    text: "text-pill-poi-text",
    border: "border-pill-poi-border",
    label: "Point of Interest",
  },
  Trail: {
    icon: TreePine,
    emoji: "🥾",
    bg: "bg-pill-trail",
    text: "text-pill-trail-text",
    border: "border-pill-trail-border",
    label: "Trail",
  },
  Misc: {
    icon: Compass,
    emoji: "✨",
    bg: "bg-pill-misc",
    text: "text-pill-misc-text",
    border: "border-pill-misc-border",
    label: "Miscellaneous",
  },
};

export default function ActivityPill({
  activity,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) {
  const [expanded, setExpanded] = useState(false);
  const config = CATEGORY_CONFIG[activity.category] || CATEGORY_CONFIG.POI;
  const Icon = config.icon;
  const trail = activity.allTrailsData;
  const linkUrl = activity.sourceUrl || activity.mapsLink;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`pill-container group relative flex flex-col rounded-2xl border ${config.border} ${config.bg}
        transition-all duration-200 hover:shadow-md cursor-grab active:cursor-grabbing`}
    >
      {/* Main row */}
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Drag handle */}
        <div className="opacity-0 group-hover:opacity-40 transition-opacity cursor-grab no-print">
          <GripVertical size={16} className={config.text} />
        </div>

        {/* Category icon pill */}
        <div
          className={`flex items-center justify-center w-9 h-9 rounded-xl ${config.bg} ${config.text} shrink-0`}
          style={{ opacity: 0.9 }}
        >
          <Icon size={18} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className={`font-semibold text-sm ${config.text} truncate`}>
              {activity.title || "Untitled"}
            </h4>
            {activity.activityTitle && (
              <span className={`text-xs ${config.text} opacity-60 truncate hidden sm:inline`}>
                — {activity.activityTitle}
              </span>
            )}
          </div>

          {linkUrl && (
            <div className="mt-1 flex flex-col gap-0.5">
              <a
                href={linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                }}
                className={`no-print inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-white/20 border border-black/5 hover:bg-white/35 transition-all duration-150 ${config.text}`}
              >
                <ExternalLink size={10} className="shrink-0 opacity-80" />
                <span className="truncate max-w-[180px] sm:max-w-[280px]">
                  {linkUrl.includes("alltrails.com")
                    ? "🔗 View AllTrails"
                    : linkUrl.includes("google.com/maps") ||
                      linkUrl.includes("maps.google.com") ||
                      linkUrl.includes("maps.app.goo.gl") ||
                      linkUrl.includes("goo.gl/maps")
                    ? "📍 View Google Maps"
                    : "🔗 View Source Link"}
                </span>
              </a>
              {/* Paper Link Optimization */}
              <div className="hidden print:block text-[10px] opacity-70 break-all font-mono leading-tight mt-0.5">
                {linkUrl}
              </div>
            </div>
          )}

          {activity.address && (
            <p className={`text-xs ${config.text} opacity-50 truncate mt-0.5`}>
              {activity.address}
            </p>
          )}
        </div>

        {/* Time badge */}
        {(activity.timeStart || activity.timeEnd) && (
          <div
            className={`flex items-center gap-1 text-xs font-medium ${config.text} opacity-70
              px-2.5 py-1 rounded-full border ${config.border} shrink-0`}
          >
            <Clock size={12} />
            {activity.timeStart}
            {activity.timeEnd && ` – ${activity.timeEnd}`}
          </div>
        )}

        {/* Trail expand toggle */}
        {trail && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            className={`p-1 rounded-lg ${config.text} opacity-50 hover:opacity-100 transition-opacity`}
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity no-print">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit?.(activity);
            }}
            className={`p-1.5 rounded-lg ${config.text} opacity-60 hover:opacity-100 hover:bg-white/30 transition-all`}
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(activity.id);
            }}
            className="p-1.5 rounded-lg text-red-400 opacity-60 hover:opacity-100 hover:bg-red-100/30 transition-all"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Trail expanded details */}
      {trail && expanded && (
        <div
          className={`flex flex-wrap items-center gap-2 px-4 pb-3 pt-1 border-t ${config.border}
            animate-fade-in`}
        >
          {trail.difficulty && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full
              ${
                trail.difficulty === "Hard"
                  ? "bg-red-100 text-red-700"
                  : trail.difficulty === "Moderate"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-green-100 text-green-700"
              }`}
            >
              {trail.difficulty}
            </span>
          )}

          {trail.distance && (
            <span
              className={`inline-flex items-center gap-1 text-xs ${config.text} opacity-70 px-2 py-1 rounded-full border ${config.border}`}
            >
              <Ruler size={12} />
              {trail.distance}
            </span>
          )}

          {trail.elevationGain && (
            <span
              className={`inline-flex items-center gap-1 text-xs ${config.text} opacity-70 px-2 py-1 rounded-full border ${config.border}`}
            >
              <TrendingUp size={12} />
              {trail.elevationGain}
            </span>
          )}

          {trail.rating && (
            <span
              className={`inline-flex items-center gap-1 text-xs ${config.text} opacity-70 px-2 py-1 rounded-full border ${config.border}`}
            >
              <Star size={12} />
              {trail.rating}
            </span>
          )}

          {trail.trailNotes && (
            <p className={`w-full text-xs ${config.text} opacity-50 mt-1`}>
              {trail.trailNotes}
            </p>
          )}
        </div>
      )}

      {/* Alternates Stack */}
      {activity.alternates && activity.alternates.length > 0 && (
        <div className={`flex flex-col gap-2 px-4 pb-3 pt-2 border-t ${config.border} animate-fade-in`}>
          <span className={`text-[10px] uppercase tracking-wider font-bold opacity-70 ${config.text}`}>
            🔄 Alternate Options:
          </span>
          <div className="flex flex-col gap-2 pl-2 border-l-2 border-black/10">
            {activity.alternates.map((alt, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg border ${config.border} bg-white/10 flex flex-col gap-1 text-[11px] ${config.text}`}
              >
                <div className="font-semibold">
                  {alt.title || "Untitled Option"}
                  {alt.activityTitle && (
                    <span className="font-normal opacity-70"> — {alt.activityTitle}</span>
                  )}
                </div>
                
                {alt.address && (
                  <div className="opacity-60 text-[10px]">
                    📍 {alt.address}
                  </div>
                )}
                
                {alt.sourceUrl && (
                  <div className="mt-0.5">
                    <a
                      href={alt.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className={`no-print inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/20 border border-black/5 hover:bg-white/35 transition-all duration-150 ${config.text} w-fit`}
                    >
                      <ExternalLink size={8} className="shrink-0 opacity-80" />
                      <span>View Option Link</span>
                    </a>
                    {/* Paper Link Optimization for Alternates */}
                    <div className="hidden print:block text-[9px] opacity-70 break-all font-mono leading-tight mt-0.5">
                      {alt.sourceUrl}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
