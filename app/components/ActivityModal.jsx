"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Hotel,
  UtensilsCrossed,
  MapPin,
  TreePine,
  Link2,
  Loader2,
  Compass,
} from "lucide-react";
import { useToast } from "./Toast";

const CATEGORIES = [
  { key: "Hotel", icon: Hotel, label: "Hotel", emoji: "🛏️" },
  { key: "Restaurant", icon: UtensilsCrossed, label: "Restaurant", emoji: "🍕" },
  { key: "POI", icon: MapPin, label: "POI", emoji: "📍" },
  { key: "Trail", icon: TreePine, label: "Trail", emoji: "🥾" },
  { key: "Misc", icon: Compass, label: "Misc", emoji: "✨" },
];

const CATEGORY_COLORS = {
  Hotel: { bg: "bg-pill-hotel", text: "text-pill-hotel-text", border: "border-pill-hotel-border" },
  Restaurant: { bg: "bg-pill-restaurant", text: "text-pill-restaurant-text", border: "border-pill-restaurant-border" },
  POI: { bg: "bg-pill-poi", text: "text-pill-poi-text", border: "border-pill-poi-border" },
  Trail: { bg: "bg-pill-trail", text: "text-pill-trail-text", border: "border-pill-trail-border" },
  Misc: { bg: "bg-pill-misc", text: "text-pill-misc-text", border: "border-pill-misc-border" },
};

const emptyForm = {
  category: "POI",
  title: "",
  activityTitle: "",
  timeStart: "",
  timeEnd: "",
  address: "",
  mapsLink: "",
  sourceUrl: "",
  notes: "",
  allTrailsData: null,
  alternates: [],
};

export default function ActivityModal({ isOpen, onClose, onSubmit, editingActivity }) {
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [linkLoading, setLinkLoading] = useState(false);
  const urlRef = useRef(null);

  useEffect(() => {
    if (editingActivity) {
      setForm({ ...emptyForm, ...editingActivity });
    } else {
      setForm(emptyForm);
    }
  }, [editingActivity, isOpen]);

  if (!isOpen) return null;

  const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleUrlParse = async (url) => {
    if (!url) return;
    const isAllTrails = url.includes("alltrails.com");
    const isMaps =
      url.includes("google.com/maps") ||
      url.includes("maps.google.com") ||
      url.includes("maps.app.goo.gl") ||
      url.includes("goo.gl/maps");

    if (!isAllTrails && !isMaps) return;

    setLinkLoading(true);
    try {
      const res = await fetch("/api/parse-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();

      if (data.error) {
        toast(`Couldn't parse link: ${data.error}`, "error");
        return;
      }

      const updates = {};
      if (data.title) updates.title = data.title;
      updates.address = data.address || "";
      if (data.mapsLink) updates.mapsLink = data.mapsLink;

      if (data.type === "trail") {
        updates.category = "Trail";
        updates.allTrailsData = data.allTrailsData || null;
      }

      updates.sourceUrl = url;
      setForm((f) => ({ ...f, ...updates }));
      toast("Link parsed successfully!", "success");
    } catch (err) {
      toast("Failed to parse link", "error");
    } finally {
      setLinkLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
    onClose();
  };

  const colors = CATEGORY_COLORS[form.category] || CATEGORY_COLORS.POI;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Slide-over drawer */}
      <div
        className="relative h-full w-full max-w-lg bg-surface border-l border-border shadow-2xl
          overflow-y-auto animate-slide-right"
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-foreground">
              {editingActivity ? "Edit Activity" : "Add Activity"}
            </h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Category Selector */}
            <div>
              <label className="block text-sm font-medium text-muted mb-2">
                Category
              </label>
              <div className="flex gap-2">
                {CATEGORIES.map((cat) => {
                  const isActive = form.category === cat.key;
                  const catColor = CATEGORY_COLORS[cat.key];
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => update("category", cat.key)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium
                        border transition-all duration-200 ${
                          isActive
                            ? `${catColor.bg} ${catColor.text} ${catColor.border}`
                            : "bg-surface-hover text-muted border-border hover:border-accent/30"
                        }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Smart URL Field */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-muted mb-1.5">
                <Link2 size={14} />
                Paste a Link
                <span className="text-xs opacity-50">(AllTrails or Google Maps)</span>
              </label>
              <div className="relative">
                <input
                  ref={urlRef}
                  type="url"
                  id="activity-url"
                  value={form.sourceUrl}
                  onChange={(e) => update("sourceUrl", e.target.value)}
                  onBlur={(e) => handleUrlParse(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleUrlParse(e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-background border border-border text-foreground
                    focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                    transition-all text-sm"
                />
                {linkLoading && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 size={16} className="animate-spin text-accent" />
                  </div>
                )}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-muted mb-1.5">
                Title
              </label>
              <input
                type="text"
                id="activity-title"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                  focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                  transition-all"
              />
            </div>

            {/* Activity Title */}
            <div>
              <label className="block text-sm font-medium text-muted mb-1.5">
                Activity Description
              </label>
              <input
                type="text"
                id="activity-description"
                value={form.activityTitle}
                onChange={(e) => update("activityTitle", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                  focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                  transition-all"
              />
            </div>

            {/* Time range */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-muted mb-1.5">
                  Start Time
                </label>
                <input
                  type="time"
                  id="activity-time-start"
                  value={form.timeStart}
                  onChange={(e) => update("timeStart", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                    focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all
                    [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted mb-1.5">
                  End Time
                </label>
                <input
                  type="time"
                  id="activity-time-end"
                  value={form.timeEnd}
                  onChange={(e) => update("timeEnd", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                    focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all
                    [color-scheme:dark]"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-medium text-muted mb-1.5">
                Address
              </label>
              <input
                type="text"
                id="activity-address"
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                  focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                  transition-all"
              />
            </div>

            {/* Trail-specific fields */}
            {form.category === "Trail" && (
              <div className="p-4 rounded-xl bg-pill-trail/30 border border-pill-trail-border space-y-3 animate-fade-in">
                <h4 className="text-sm font-semibold text-emerald-400">
                  🥾 Trail Details
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-emerald-300 font-medium mb-1">
                      Difficulty
                    </label>
                    <select
                      id="trail-difficulty"
                      value={form.allTrailsData?.difficulty || ""}
                      onChange={(e) =>
                        update("allTrailsData", {
                          ...form.allTrailsData,
                          difficulty: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-sm
                        focus:outline-none focus:border-accent"
                    >
                      <option value="">Select...</option>
                      <option>Easy</option>
                      <option>Moderate</option>
                      <option>Hard</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-300 font-medium mb-1">
                      Rating
                    </label>
                    <input
                      type="text"
                      id="trail-rating"
                      value={form.allTrailsData?.rating || ""}
                      onChange={(e) =>
                        update("allTrailsData", {
                          ...form.allTrailsData,
                          rating: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-sm
                        focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-300 font-medium mb-1">
                      Distance
                    </label>
                    <input
                      type="text"
                      id="trail-distance"
                      value={form.allTrailsData?.distance || ""}
                      onChange={(e) =>
                        update("allTrailsData", {
                          ...form.allTrailsData,
                          distance: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-sm
                        focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-emerald-300 font-medium mb-1">
                      Elevation Gain
                    </label>
                    <input
                      type="text"
                      id="trail-elevation"
                      value={form.allTrailsData?.elevationGain || ""}
                      onChange={(e) =>
                        update("allTrailsData", {
                          ...form.allTrailsData,
                          elevationGain: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-sm
                        focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-emerald-300 font-medium mb-1">
                    Trail Notes
                  </label>
                  <textarea
                    id="trail-notes"
                    value={form.allTrailsData?.trailNotes || ""}
                    onChange={(e) =>
                      update("allTrailsData", {
                        ...form.allTrailsData,
                        trailNotes: e.target.value,
                      })
                    }
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-sm
                      focus:outline-none focus:border-accent resize-none"
                  />
                </div>
              </div>
            )}

            {/* Alternates Section */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <span>🔄 Alternate Options</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const currentAlternates = form.alternates || [];
                    update("alternates", [
                      ...currentAlternates,
                      { title: "", activityTitle: "", address: "", sourceUrl: "" },
                    ]);
                  }}
                  className="text-xs text-accent hover:text-accent-hover font-medium flex items-center gap-1 cursor-pointer"
                >
                  + Add Option
                </button>
              </div>

              {(form.alternates || []).map((alt, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-surface-hover border border-border relative space-y-3 animate-fade-in">
                  <button
                    type="button"
                    onClick={() => {
                      const list = [...form.alternates];
                      list.splice(idx, 1);
                      update("alternates", list);
                    }}
                    className="absolute right-3 top-3 text-muted hover:text-red-400 transition-colors cursor-pointer"
                    title="Remove Alternate"
                  >
                    <X size={14} />
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-muted mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={alt.title}
                        onChange={(e) => {
                          const list = [...form.alternates];
                          list[idx] = { ...list[idx], title: e.target.value };
                          update("alternates", list);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-muted mb-1">
                        Description
                      </label>
                      <input
                        type="text"
                        value={alt.activityTitle}
                        onChange={(e) => {
                          const list = [...form.alternates];
                          list[idx] = { ...list[idx], activityTitle: e.target.value };
                          update("alternates", list);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-muted mb-1">
                        Address
                      </label>
                      <input
                        type="text"
                        value={alt.address}
                        onChange={(e) => {
                          const list = [...form.alternates];
                          list[idx] = { ...list[idx], address: e.target.value };
                          update("alternates", list);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-muted mb-1">
                        Link URL
                      </label>
                      <input
                        type="url"
                        value={alt.sourceUrl}
                        onChange={(e) => {
                          const list = [...form.alternates];
                          list[idx] = { ...list[idx], sourceUrl: e.target.value };
                          update("alternates", list);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-muted mb-1.5">
                Notes
              </label>
              <textarea
                id="activity-notes"
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                  focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                  transition-all resize-none"
              />
            </div>

            {/* Submit */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl font-medium text-muted border border-border
                  hover:bg-surface-hover transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="save-activity-btn"
                className="flex-1 py-2.5 rounded-xl font-semibold text-white bg-accent hover:bg-accent-hover
                  transition-all hover:shadow-[0_4px_20px_rgba(99,102,241,0.3)]"
              >
                {editingActivity ? "Save Changes" : "Add Activity"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
