"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Link2,
  Loader2,
  Mountain,
  GitBranch,
  Plus,
  StickyNote,
} from "lucide-react";
import { useToast } from "./Toast";
import {
  CATEGORY_LIST,
  getCategoryStyle,
  sanitizeActivityTitle,
} from "../lib/categories";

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

export default function ActivityModal({
  isOpen,
  onClose,
  onSubmit,
  editingActivity,
}) {
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [linkLoading, setLinkLoading] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const urlRef = useRef(null);

  useEffect(() => {
    if (editingActivity) {
      setForm({ ...emptyForm, ...editingActivity });
      setShowNotes(
        Boolean(editingActivity.notes && editingActivity.notes.trim())
      );
    } else {
      setForm(emptyForm);
      setShowNotes(false);
    }
  }, [editingActivity, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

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
        toast(`Could not parse link: ${data.error}`, "error");
        return;
      }

      const updates = {};
      if (data.title) updates.title = sanitizeActivityTitle(data.title);
      updates.address = data.address || "";
      if (data.mapsLink) updates.mapsLink = data.mapsLink;

      if (data.type === "trail") {
        updates.category = "Trail";
        updates.allTrailsData = data.allTrailsData || null;
      }

      updates.sourceUrl = url;
      setForm((f) => ({ ...f, ...updates }));
      toast("Link parsed", "success");
    } catch {
      toast("Failed to parse link", "error");
    } finally {
      setLinkLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      title: sanitizeActivityTitle(form.title),
    });
    onClose();
  };

  const inputClass =
    "w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-sm placeholder:text-muted/60 focus:outline-none focus:border-border-strong transition-colors";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
    >
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />

      <div className="relative h-full w-full max-w-md bg-surface border-l border-border overflow-y-auto animate-slide-right">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-border">
            <h2
              id="activity-modal-title"
              className="font-display text-xl font-medium text-foreground"
            >
              {editingActivity ? "Edit Activity" : "Add Activity"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Compact Header Block: Category + Paste a Link */}
            <div className="p-4 rounded-lg bg-background border border-border space-y-3">
              <div>
                <span className="block text-xs font-medium text-muted mb-2">
                  Category
                </span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_LIST.map((cat) => {
                    const isActive = form.category === cat.key;
                    const catStyle = getCategoryStyle(cat.key);
                    const CatIcon = cat.icon;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => update("category", cat.key)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium
                          border transition-colors cursor-pointer ${
                            isActive
                              ? catStyle.activePill
                              : "bg-surface text-muted border-border hover:text-foreground hover:border-border-strong"
                          }`}
                      >
                        <CatIcon size={13} className="shrink-0" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="activity-url"
                  className="flex items-center gap-1.5 text-xs font-medium text-muted mb-1"
                >
                  <Link2 size={12} />
                  <span>Paste a Link</span>
                  <span className="text-[11px] text-muted/60">
                    (AllTrails or Google Maps)
                  </span>
                </label>
                <div className="relative">
                  <input
                    ref={urlRef}
                    type="url"
                    id="activity-url"
                    placeholder="https://maps.google.com/... or alltrails.com/..."
                    value={form.sourceUrl}
                    onChange={(e) => update("sourceUrl", e.target.value)}
                    onBlur={(e) => handleUrlParse(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleUrlParse(e.target.value);
                      }
                    }}
                    className={`${inputClass} pr-9`}
                  />
                  {linkLoading && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Loader2
                        size={15}
                        className="animate-spin text-accent-text"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Title & Address side-by-side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="activity-title"
                  className="block text-xs font-medium text-muted mb-1"
                >
                  Title
                </label>
                <input
                  type="text"
                  id="activity-title"
                  placeholder="Zion National Park"
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="activity-address"
                  className="block text-xs font-medium text-muted mb-1"
                >
                  Address
                </label>
                <input
                  type="text"
                  id="activity-address"
                  placeholder="Street, city, or landmark"
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Activity Description */}
            <div>
              <label
                htmlFor="activity-description"
                className="block text-xs font-medium text-muted mb-1"
              >
                Activity Description
              </label>
              <input
                type="text"
                id="activity-description"
                placeholder="Lunch and walking"
                value={form.activityTitle}
                onChange={(e) => update("activityTitle", e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Time range */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="activity-time-start"
                  className="block text-xs font-medium text-muted mb-1"
                >
                  Start Time
                </label>
                <input
                  type="time"
                  id="activity-time-start"
                  value={form.timeStart}
                  onChange={(e) => update("timeStart", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="activity-time-end"
                  className="block text-xs font-medium text-muted mb-1"
                >
                  End Time
                </label>
                <input
                  type="time"
                  id="activity-time-end"
                  value={form.timeEnd}
                  onChange={(e) => update("timeEnd", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Trail-specific fields */}
            {form.category === "Trail" && (
              <div className="p-4 rounded-lg bg-[#6ca67c]/[0.06] border border-[#6ca67c]/25 space-y-3 animate-fade-in">
                <h4 className="text-xs font-semibold text-[#8ec49d] flex items-center gap-2">
                  <Mountain size={13} />
                  <span>Trail Details</span>
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="trail-difficulty"
                      className="block text-[11px] text-[#8ec49d]/85 font-medium mb-1"
                    >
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
                      className="w-full px-3 py-2 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
                    >
                      <option value="">Select...</option>
                      <option>Easy</option>
                      <option>Moderate</option>
                      <option>Hard</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="trail-rating"
                      className="block text-[11px] text-[#8ec49d]/85 font-medium mb-1"
                    >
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
                      className="w-full px-3 py-2 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="trail-distance"
                      className="block text-[11px] text-[#8ec49d]/85 font-medium mb-1"
                    >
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
                      className="w-full px-3 py-2 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="trail-elevation"
                      className="block text-[11px] text-[#8ec49d]/85 font-medium mb-1"
                    >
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
                      className="w-full px-3 py-2 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="trail-notes"
                    className="block text-[11px] text-[#8ec49d]/85 font-medium mb-1"
                  >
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
                    className="w-full px-3 py-2 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:border-border-strong resize-none"
                  />
                </div>
              </div>
            )}

            {/* Alternates Section */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-foreground flex items-center gap-2">
                  <GitBranch size={13} className="text-muted" />
                  <span>Alternate Options</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const currentAlternates = form.alternates || [];
                    update("alternates", [
                      ...currentAlternates,
                      {
                        title: "",
                        activityTitle: "",
                        address: "",
                        sourceUrl: "",
                      },
                    ]);
                  }}
                  className="text-xs text-accent-text hover:text-foreground font-medium flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus size={12} />
                  <span>Add Option</span>
                </button>
              </div>

              {(form.alternates || []).map((alt, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-background border border-border relative space-y-3 animate-fade-in"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const list = [...form.alternates];
                      list.splice(idx, 1);
                      update("alternates", list);
                    }}
                    className="absolute right-2 top-2 p-1 text-muted hover:text-[#d995a3] transition-colors cursor-pointer"
                    title="Remove Alternate"
                    aria-label="Remove alternate option"
                  >
                    <X size={13} />
                  </button>

                  <div className="grid grid-cols-2 gap-3 pr-6">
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
                        className="w-full px-2.5 py-1.5 rounded-md bg-surface border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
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
                          list[idx] = {
                            ...list[idx],
                            activityTitle: e.target.value,
                          };
                          update("alternates", list);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-md bg-surface border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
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
                        className="w-full px-2.5 py-1.5 rounded-md bg-surface border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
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
                          list[idx] = {
                            ...list[idx],
                            sourceUrl: e.target.value,
                          };
                          update("alternates", list);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-md bg-surface border border-border text-foreground text-xs focus:outline-none focus:border-border-strong"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Collapsible Notes */}
            <div className="border-t border-border pt-4">
              {!showNotes ? (
                <button
                  type="button"
                  onClick={() => setShowNotes(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground transition-colors cursor-pointer"
                >
                  <StickyNote size={13} />
                  <span>+ Add notes</span>
                </button>
              ) : (
                <div className="animate-fade-in">
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="activity-notes"
                      className="text-xs font-medium text-muted flex items-center gap-1.5"
                    >
                      <StickyNote size={12} />
                      <span>Notes</span>
                    </label>
                    {!form.notes.trim() && (
                      <button
                        type="button"
                        onClick={() => setShowNotes(false)}
                        className="text-[11px] text-muted hover:text-foreground cursor-pointer"
                      >
                        Hide
                      </button>
                    )}
                  </div>
                  <textarea
                    id="activity-notes"
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    rows={3}
                    placeholder="Booking confirmation, tips, or reminders..."
                    className={`${inputClass} resize-none`}
                  />
                </div>
              )}
            </div>

            {/* Submit */}
            <div className="flex gap-3 pt-4 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2 rounded-lg text-xs font-medium text-muted border border-border
                  hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="save-activity-btn"
                className="flex-1 py-2 rounded-lg text-xs font-semibold text-[#0e0e0d] bg-accent hover:bg-accent-hover
                  active:scale-[0.99] transition-colors cursor-pointer"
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
