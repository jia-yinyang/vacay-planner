"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Plus, Search, X, Upload } from "lucide-react";
import TripCard from "./components/TripCard";
import NewTripModal from "./components/NewTripModal";
import VoyageMark from "./components/VoyageMark";
import { ToastProvider, useToast } from "./components/Toast";
import { useRouter } from "next/navigation";
import { downloadTripAsJson, importTripJsonFile } from "./lib/tripJson";

function Dashboard() {
  const router = useRouter();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTag, setActiveTag] = useState("All");

  const fetchTrips = async () => {
    try {
      const res = await fetch("/api/trips");
      const data = await res.json();
      setTrips(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch trips:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const handleDeleteTrip = async (tripId) => {
    try {
      const res = await fetch(`/api/trips/${tripId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete itinerary");
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
      toast("Itinerary deleted", "success");
    } catch (err) {
      toast(err.message || "Failed to delete itinerary", "error");
    }
  };

  const handleExportTrip = async (tripSummary) => {
    try {
      const res = await fetch(`/api/trips/${tripSummary.id}`);
      if (!res.ok) throw new Error("Failed to load itinerary data");
      const fullTrip = await res.json();
      downloadTripAsJson(fullTrip);
      toast(`Exported "${fullTrip.title || "itinerary"}"`, "success");
    } catch (err) {
      toast(err.message || "Failed to export JSON", "error");
    }
  };

  const triggerImportPicker = () => {
    if (importing) return;
    fileInputRef.current?.click();
  };

  const handleImportFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    try {
      const result = await importTripJsonFile(file);
      await fetchTrips();
      const count = result.count || 1;
      const firstTitle = result.trips?.[0]?.title;
      toast(
        count === 1 && firstTitle
          ? `Imported "${firstTitle}"`
          : `Imported ${count} itineraries`,
        "success"
      );
    } catch (err) {
      toast(err.message || "Failed to import JSON", "error");
    } finally {
      setImporting(false);
    }
  };

  const availableTags = useMemo(() => {
    const tags = new Set();
    trips.forEach((t) => {
      if (t.tag && t.tag.trim()) tags.add(t.tag.trim());
    });
    return ["All", ...Array.from(tags)];
  }, [trips]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trips.filter((t) => {
      const matchesTag = activeTag === "All" || (t.tag || "").trim() === activeTag;
      if (!matchesTag) return false;
      if (!q) return true;
      return (
        (t.title || "").toLowerCase().includes(q) ||
        (t.destination || "").toLowerCase().includes(q) ||
        (t.tag || "").toLowerCase().includes(q)
      );
    });
  }, [trips, searchQuery, activeTag]);

  const openCreate = () => {
    setEditingTrip(null);
    setShowModal(true);
  };

  const openEdit = (trip) => {
    setEditingTrip(trip);
    setShowModal(true);
  };

  const formattedCount = String(trips.length).padStart(2, "0");

  return (
    <div className="min-h-screen bg-background">
      {/* Hidden JSON File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportFileChange}
        className="sr-only"
        aria-label="Import itinerary JSON file"
      />

      {/* Solid Editorial Header */}
      <header className="no-print border-b border-border bg-background sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <VoyageMark size={22} className="text-foreground shrink-0" />
            <div className="flex items-baseline gap-3">
              <span className="font-display text-lg font-medium tracking-tight text-foreground">
                Voyage
              </span>
              <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-wider text-muted">
                Local Planner
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerImportPicker}
              disabled={importing}
              id="import-trip-btn"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium
                text-muted border border-border bg-surface hover:text-foreground hover:border-border-strong
                hover:bg-surface-hover transition-colors duration-150 cursor-pointer disabled:opacity-50"
            >
              <Upload size={14} />
              <span>{importing ? "Importing..." : "Import JSON"}</span>
            </button>

            <button
              type="button"
              onClick={openCreate}
              id="new-trip-btn"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold
                text-[#0e0e0d] bg-accent hover:bg-accent-hover active:scale-[0.99]
                transition-colors duration-150 cursor-pointer"
            >
              <Plus size={14} />
              <span>New Itinerary</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 border-b border-border">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-muted mb-1">
              {loading ? "Loading" : `${formattedCount} ${trips.length === 1 ? "Trip" : "Trips"}`}
            </div>
            <h1 className="font-display text-3xl font-medium tracking-tight text-foreground">
              Itineraries
            </h1>
          </div>

          {/* Search & Tag Filter */}
          {!loading && trips.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {availableTags.length > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                  {availableTags.map((tag) => {
                    const isActive = activeTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setActiveTag(tag)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          isActive
                            ? "bg-surface-hover text-foreground border-border-strong"
                            : "bg-transparent text-muted border-transparent hover:text-foreground hover:bg-surface"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="relative w-full sm:w-56">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter itineraries"
                  aria-label="Filter itineraries"
                  className="w-full pl-8 pr-8 py-2 rounded-lg bg-surface border border-border text-xs text-foreground
                    placeholder:text-muted/70 focus:outline-none focus:border-border-strong transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {loading ? (
          /* Loading skeletons */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-lg bg-surface border border-border p-6 space-y-3">
                <div className="skeleton h-3 w-1/3" />
                <div className="skeleton h-6 w-2/3" />
                <div className="skeleton h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : trips.length === 0 ? (
          /* Clean Empty State */
          <div className="flex flex-col items-start justify-center py-16 px-8 rounded-lg bg-surface border border-border max-w-xl">
            <VoyageMark size={28} className="text-foreground mb-4" />
            <h2 className="font-display text-2xl font-medium text-foreground mb-2">
              No itineraries yet
            </h2>
            <p className="text-sm text-muted mb-6">
              Start a trip to organize daily stops, bookings, and trail notes, or import an existing JSON export.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openCreate}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold
                  text-[#0e0e0d] bg-accent hover:bg-accent-hover active:scale-[0.99]
                  transition-colors duration-150 cursor-pointer"
              >
                <Plus size={14} />
                <span>Create First Itinerary</span>
              </button>

              <button
                type="button"
                onClick={triggerImportPicker}
                disabled={importing}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium
                  text-foreground bg-background border border-border hover:border-border-strong
                  hover:bg-surface-hover transition-colors duration-150 cursor-pointer disabled:opacity-50"
              >
                <Upload size={14} />
                <span>{importing ? "Importing..." : "Import JSON"}</span>
              </button>
            </div>
          </div>
        ) : (
          /* 2-Column Editorial Trip Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTrips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                onClick={() => router.push(`/trip/${trip.id}`)}
                onEdit={openEdit}
                onDelete={handleDeleteTrip}
                onExport={handleExportTrip}
              />
            ))}

            {/* Add trip tile */}
            <button
              type="button"
              onClick={openCreate}
              className="group flex flex-col items-center justify-center gap-2 p-6
                rounded-lg border border-dashed border-border bg-transparent text-muted
                hover:border-border-strong hover:text-foreground hover:bg-surface
                transition-colors duration-150 min-h-[144px] cursor-pointer"
            >
              <Plus size={18} className="text-muted group-hover:text-accent-text transition-colors" />
              <span className="text-xs font-medium">Add Itinerary</span>
            </button>
          </div>
        )}
      </main>

      <NewTripModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingTrip(null);
        }}
        onCreated={fetchTrips}
        editingTrip={editingTrip}
        onImportClick={triggerImportPicker}
      />
    </div>
  );
}

export default function Page() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}
