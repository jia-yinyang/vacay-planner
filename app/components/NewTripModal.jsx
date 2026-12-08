"use client";

import { useState, useEffect } from "react";
import { X, Upload } from "lucide-react";
import { useToast } from "./Toast";
import {
  TRIP_ACCENT_COLORS,
  TRIP_ICONS,
  TRIP_TAG_PRESETS,
} from "../lib/categories";

const emptyForm = {
  title: "",
  destination: "",
  startDate: "",
  endDate: "",
  coverColor: TRIP_ACCENT_COLORS[0].hex,
  icon: "Compass",
  tag: "",
};

export default function NewTripModal({
  isOpen,
  onClose,
  onCreated,
  editingTrip = null,
  onImportClick,
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (editingTrip) {
      setForm({
        title: editingTrip.title || "",
        destination: editingTrip.destination || "",
        startDate: editingTrip.startDate || "",
        endDate: editingTrip.endDate || "",
        coverColor: editingTrip.coverColor || TRIP_ACCENT_COLORS[0].hex,
        icon: editingTrip.icon || "Compass",
        tag: editingTrip.tag || "",
      });
    } else {
      setForm(emptyForm);
    }
  }, [editingTrip, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.startDate || !form.endDate) return;

    setLoading(true);
    try {
      const isEditing = Boolean(editingTrip?.id);
      const url = isEditing ? `/api/trips/${editingTrip.id}` : "/api/trips";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        throw new Error(
          isEditing ? "Failed to update itinerary" : "Failed to create itinerary"
        );
      }
      const trip = await res.json();
      toast(isEditing ? "Itinerary updated" : "Itinerary created", "success");
      onCreated?.(trip);
      onClose();
      setForm(emptyForm);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-sm placeholder:text-muted/60 focus:outline-none focus:border-border-strong transition-colors";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-modal-title"
    >
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />

      <div className="relative w-full max-w-md bg-surface border border-border rounded-lg shadow-xl overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: form.coverColor }}
              aria-hidden="true"
            />
            <h2
              id="trip-modal-title"
              className="font-display text-lg font-medium text-foreground"
            >
              {editingTrip ? "Edit Itinerary" : "New Itinerary"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {!editingTrip && onImportClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onImportClick();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium
                  text-muted border border-border bg-background hover:text-foreground hover:border-border-strong
                  transition-colors cursor-pointer"
              >
                <Upload size={12} />
                <span>Import JSON</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-trip-title"
                className="block text-xs font-medium text-muted mb-1"
              >
                Trip Name
              </label>
              <input
                type="text"
                id="new-trip-title"
                placeholder="Seattle Summer 2026"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
                autoFocus
              />
            </div>

            <div>
              <label
                htmlFor="new-trip-destination"
                className="block text-xs font-medium text-muted mb-1"
              >
                Destination
              </label>
              <input
                type="text"
                id="new-trip-destination"
                placeholder="Seattle, WA"
                value={form.destination}
                onChange={(e) =>
                  setForm({ ...form, destination: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-trip-start-date"
                className="block text-xs font-medium text-muted mb-1"
              >
                Start Date
              </label>
              <input
                type="date"
                id="new-trip-start-date"
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor="new-trip-end-date"
                className="block text-xs font-medium text-muted mb-1"
              >
                End Date
              </label>
              <input
                type="date"
                id="new-trip-end-date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          {/* Identification */}
          <div className="p-4 rounded-lg bg-background border border-border space-y-3">
            <div>
              <label
                htmlFor="new-trip-tag"
                className="block text-xs font-medium text-muted mb-1"
              >
                Label / Tag
              </label>
              <input
                type="text"
                id="new-trip-tag"
                placeholder="Family, Road Trip, Work"
                maxLength={24}
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value })}
                className={inputClass}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {TRIP_TAG_PRESETS.map((preset) => {
                  const isActive =
                    form.tag.toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setForm({ ...form, tag: isActive ? "" : preset })
                      }
                      className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                        isActive
                          ? "bg-accent/15 text-accent-text border-accent/40"
                          : "bg-surface text-muted border-border hover:text-foreground hover:border-border-strong"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-muted mb-1.5">
                Marker Icon
              </span>
              <div className="grid grid-cols-8 gap-1.5">
                {TRIP_ICONS.map((item) => {
                  const ItemIcon = item.icon;
                  const isActive = form.icon === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      onClick={() => setForm({ ...form, icon: item.key })}
                      className={`h-8 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                        isActive
                          ? "bg-accent/15 text-accent-text border-accent/50"
                          : "bg-surface text-muted border-border hover:text-foreground hover:border-border-strong"
                      }`}
                    >
                      <ItemIcon size={14} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-muted mb-1.5">
                Color Marker
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {TRIP_ACCENT_COLORS.map((c) => {
                  const isActive = form.coverColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      aria-label={`Select ${c.name}`}
                      onClick={() => setForm({ ...form, coverColor: c.hex })}
                      className={`w-6 h-6 rounded-md transition-transform cursor-pointer ${
                        isActive
                          ? "ring-2 ring-foreground ring-offset-2 ring-offset-background scale-105"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2 border-t border-border">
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
              id="create-trip-btn"
              disabled={loading || !form.title || !form.startDate || !form.endDate}
              className="flex-1 py-2 rounded-lg text-xs font-semibold text-[#0e0e0d] transition-colors
                bg-accent hover:bg-accent-hover active:scale-[0.99]
                disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading
                ? "Saving..."
                : editingTrip
                ? "Save Changes"
                : "Create Itinerary"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
