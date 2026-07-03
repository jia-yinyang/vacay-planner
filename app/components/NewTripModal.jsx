"use client";

import { useState } from "react";
import { X, Palette } from "lucide-react";
import { useToast } from "./Toast";

const COLORS = [
  "#6366f1", // indigo
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#ef4444", // red
  "#f97316", // orange
  "#eab308", // yellow
  "#22c55e", // green
  "#14b8a6", // teal
  "#06b6d4", // cyan
  "#3b82f6", // blue
];

export default function NewTripModal({ isOpen, onClose, onCreated }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    destination: "",
    startDate: "",
    endDate: "",
    coverColor: COLORS[0],
  });

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.startDate || !form.endDate) return;

    setLoading(true);
    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to create trip");
      const trip = await res.json();
      toast("Trip created!", "success");
      onCreated?.(trip);
      onClose();
      setForm({ title: "", destination: "", startDate: "", endDate: "", coverColor: COLORS[0] });
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md mx-4 bg-surface border border-border rounded-2xl shadow-2xl animate-scale-in">
        {/* Gradient preview strip */}
        <div
          className="h-3 rounded-t-2xl transition-colors duration-300"
          style={{
            background: `linear-gradient(135deg, ${form.coverColor}, ${form.coverColor}88)`,
          }}
        />

        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">New Trip</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-muted mb-1.5">
                Trip Name
              </label>
              <input
                type="text"
                id="new-trip-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                  focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                  transition-all"
                autoFocus
              />
            </div>

            {/* Destination */}
            <div>
              <label className="block text-sm font-medium text-muted mb-1.5">
                Destination
              </label>
              <input
                type="text"
                id="new-trip-destination"
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                  focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
                  transition-all"
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-muted mb-1.5">
                  Start Date
                </label>
                <input
                  type="date"
                  id="new-trip-start-date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                    focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all
                    [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted mb-1.5">
                  End Date
                </label>
                <input
                  type="date"
                  id="new-trip-end-date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground
                    focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all
                    [color-scheme:dark]"
                />
              </div>
            </div>

            {/* Color Picker */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-muted mb-2">
                <Palette size={14} />
                Accent Color
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm({ ...form, coverColor: color })}
                    className={`w-7 h-7 rounded-full transition-all duration-200 ${
                      form.coverColor === color
                        ? "ring-2 ring-offset-2 ring-offset-surface scale-110"
                        : "hover:scale-110"
                    }`}
                    style={{
                      backgroundColor: color,
                      ringColor: color,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              id="create-trip-btn"
              disabled={loading || !form.title || !form.startDate || !form.endDate}
              className="w-full py-2.5 rounded-xl font-semibold text-white transition-all duration-200
                bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed
                hover:shadow-[0_4px_20px_rgba(99,102,241,0.3)]"
            >
              {loading ? "Creating..." : "Create Trip"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
