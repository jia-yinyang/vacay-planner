"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  MapPin,
  Calendar,
  FileDown,
  Download,
  ArrowUpRight,
  GitBranch,
} from "lucide-react";
import DaySidebar from "../../components/DaySidebar";
import Timeline from "../../components/Timeline";
import ActivityPill from "../../components/ActivityPill";
import ActivityModal from "../../components/ActivityModal";
import PrintButton from "../../components/PrintButton";
import PrintModal from "../../components/PrintModal";
import { ToastProvider, useToast } from "../../components/Toast";
import { useCollaborativeProject } from "../../hooks/useCollaborativeProject";
import {
  getCategoryStyle,
  getLinkLabel,
  sanitizeActivityTitle,
  formatTimeDisplay,
} from "../../lib/categories";
import { downloadTripAsJson } from "../../lib/tripJson";

function TripView() {
  const { tripId } = useParams();
  const router = useRouter();
  const toast = useToast();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeDay, setActiveDay] = useState(0);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [printLayout, setPrintLayout] = useState("regular");
  const [printTextSize, setPrintTextSize] = useState("medium");
  const [isPrinting, setIsPrinting] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  const [viewMode, setViewMode] = useState("timeline"); // "timeline" or "table"
  const [hideLinksInTable, setHideLinksInTable] = useState(false);

  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };
    window.addEventListener("afterprint", handleAfterPrint);
    return () => window.removeEventListener("afterprint", handleAfterPrint);
  }, []);

  const fetchTrip = useCallback(async () => {
    try {
      const res = await fetch(`/api/trips/${tripId}`);
      if (!res.ok) throw new Error("Trip not found");
      const data = await res.json();
      setTrip(data);
    } catch (err) {
      toast("Failed to load trip", "error");
      router.push("/");
    } finally {
      setLoading(false);
    }
  }, [tripId, router, toast]);

  useEffect(() => {
    fetchTrip();
  }, [fetchTrip]);

  const { collaborators, localUser, sendPresenceUpdate, notifyMutation } = useCollaborativeProject(
    tripId,
    useCallback(() => {
      fetchTrip();
    }, [fetchTrip])
  );

  const tripLoadedId = trip?.id;
  useEffect(() => {
    if (tripLoadedId) {
      sendPresenceUpdate({ activeDay });
    }
  }, [activeDay, tripLoadedId, sendPresenceUpdate]);

  // ─── Handlers ──────────────────────────────────────────────

  const handleAddDay = async () => {
    try {
      const res = await fetch(`/api/trips/${tripId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "addDay" }),
      });
      const updated = await res.json();
      setTrip(updated);
      setActiveDay(updated.days.length - 1);
      toast("Day added!", "success");
      notifyMutation();
    } catch {
      toast("Failed to add day", "error");
    }
  };

  const handleSaveTitle = async () => {
    if (!titleDraft.trim()) return;
    try {
      const res = await fetch(`/api/trips/${tripId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: titleDraft.trim() }),
      });
      const updated = await res.json();
      setTrip(updated);
      setEditingTitle(false);
      toast("Title updated!", "success");
      notifyMutation();
    } catch {
      toast("Failed to update title", "error");
    }
  };

  const handleDeleteTrip = async () => {
    try {
      await fetch(`/api/trips/${tripId}`, { method: "DELETE" });
      toast("Trip deleted", "success");
      router.push("/");
    } catch {
      toast("Failed to delete trip", "error");
    }
  };

  const handleAddActivity = async (formData) => {
    try {
      const res = await fetch(`/api/trips/${tripId}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayIndex: activeDay, ...formData }),
      });
      if (!res.ok) throw new Error("Failed");
      await fetchTrip();
      toast("Activity added!", "success");
      notifyMutation();
    } catch {
      toast("Failed to add activity", "error");
    }
  };

  const handleEditActivity = async (formData) => {
    try {
      const res = await fetch(`/api/trips/${tripId}/activities`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayIndex: activeDay,
          activityId: formData.id,
          ...formData,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      await fetchTrip();
      toast("Activity updated!", "success");
      notifyMutation();
    } catch {
      toast("Failed to update activity", "error");
    }
  };

  const handleDeleteActivity = async (activityId) => {
    try {
      const res = await fetch(
        `/api/trips/${tripId}/activities?dayIndex=${activeDay}&activityId=${activityId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed");
      await fetchTrip();
      toast("Activity removed", "success");
      notifyMutation();
    } catch {
      toast("Failed to delete activity", "error");
    }
  };

  const handleReorder = async (orderedIds) => {
    try {
      await fetch(`/api/trips/${tripId}/activities`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayIndex: activeDay, orderedIds }),
      });
      await fetchTrip();
      notifyMutation();
    } catch {
      toast("Failed to reorder", "error");
    }
  };

  const handleActivitySubmit = (formData) => {
    if (editingActivity) {
      handleEditActivity({ ...formData, id: editingActivity.id });
    } else {
      handleAddActivity(formData);
    }
    setEditingActivity(null);
  };

  const openEdit = (activity) => {
    setEditingActivity(activity);
    setShowActivityModal(true);
  };

  const openAdd = () => {
    setEditingActivity(null);
    setShowActivityModal(true);
  };

  // ─── Loading ───────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 animate-fade-in">
          <div className="skeleton w-12 h-12 rounded-2xl" />
          <div className="skeleton w-40 h-5" />
          <div className="skeleton w-24 h-4" />
        </div>
      </div>
    );
  }

  if (!trip) return null;

  const currentDay = trip.days[activeDay];

  // ─── Render ────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top Bar */}
      <header className="no-print border-b border-border bg-background sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-4">
          {/* Back */}
          <button
            onClick={() => router.push("/")}
            aria-label="Back to itineraries"
            className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>

          {/* Title */}
          <div className="flex-1 min-w-0">
            {editingTitle ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveTitle();
                    if (e.key === "Escape") setEditingTitle(false);
                  }}
                  className="font-display text-lg font-medium bg-surface border border-border-strong rounded-md px-3 py-1
                    text-foreground focus:outline-none focus:border-accent"
                  autoFocus
                />
                <button
                  onClick={handleSaveTitle}
                  className="p-1.5 rounded-md text-[#8ec49d] hover:bg-[#6ca67c]/10 cursor-pointer"
                >
                  <Check size={16} />
                </button>
                <button
                  onClick={() => setEditingTitle(false)}
                  className="p-1.5 rounded-md text-muted hover:bg-surface-hover cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div className="group flex items-center gap-2">
                <h1
                  className="font-display text-xl font-medium tracking-tight text-foreground truncate cursor-pointer hover:text-accent-text transition-colors"
                  onClick={() => {
                    setTitleDraft(trip.title);
                    setEditingTitle(true);
                  }}
                >
                  {trip.title}
                </h1>
                <button
                  onClick={() => {
                    setTitleDraft(trip.title);
                    setEditingTitle(true);
                  }}
                  aria-label="Edit trip title"
                  className="p-1 rounded-md text-muted hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <Pencil size={13} />
                </button>
              </div>
            )}

            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-muted mt-0.5">
              {trip.destination && (
                <span className="flex items-center gap-1">
                  <MapPin size={11} />
                  {trip.destination}
                </span>
              )}
              {(trip.startDate || trip.endDate) && (
                <span className="flex items-center gap-1">
                  <Calendar size={11} />
                  {trip.startDate
                    ? new Date(trip.startDate + "T00:00:00").toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : "TBD"}{" "}
                  -{" "}
                  {trip.endDate
                    ? new Date(trip.endDate + "T00:00:00").toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "TBD"}
                </span>
              )}
            </div>
          </div>

          {/* Collaborator Avatars */}
          <div className="flex items-center -space-x-1.5 mr-2 no-print">
            {collaborators.map((c) => (
              <div
                key={c.id}
                title={c.name}
                className="w-7 h-7 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold text-white cursor-default select-none"
                style={{ backgroundColor: c.color }}
              >
                {c.name.split(" ").map((n) => n[0]).join("")}
              </div>
            ))}
            {localUser && (
              <div
                title={`${localUser.name} (You)`}
                className="w-7 h-7 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold text-white ring-1 ring-border-strong cursor-default select-none"
                style={{ backgroundColor: localUser.color }}
              >
                {localUser.name.split(" ").map((n) => n[0]).join("")}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                downloadTripAsJson(trip);
                toast(`Exported "${trip.title || "itinerary"}"`, "success");
              }}
              id="export-json-btn"
              className="no-print flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium
                text-muted border border-border bg-surface hover:text-foreground hover:border-border-strong
                hover:bg-surface-hover transition-colors cursor-pointer"
              title="Export trip data as JSON"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => exportToDocx(trip, viewMode === "table" ? "table" : "regular", hideLinksInTable)}
              className="no-print flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium
                text-muted border border-border bg-surface hover:text-foreground hover:border-border-strong
                hover:bg-surface-hover transition-colors cursor-pointer"
              title="Export as DOCX"
            >
              <FileDown size={14} />
              <span className="hidden sm:inline">Export DOCX</span>
            </button>

            <PrintButton onClick={() => setShowPrintModal(true)} />

            {showDeleteConfirm ? (
              <div className="flex items-center gap-1 animate-scale-in">
                <span className="text-xs text-[#d995a3] mr-1">Delete?</span>
                <button
                  onClick={handleDeleteTrip}
                  className="px-2.5 py-1.5 rounded-md text-xs font-semibold text-[#0e0e0d] bg-[#c47a8a] hover:bg-[#d18a99] transition-colors cursor-pointer"
                >
                  Yes
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-muted border border-border hover:bg-surface-hover transition-colors cursor-pointer"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-2 rounded-lg text-muted hover:text-[#d995a3] hover:bg-[#c47a8a]/10 transition-colors cursor-pointer"
                title="Delete Trip"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Print-only header */}
      <div className="hidden print-title">{trip.title}</div>
      <div className="hidden print-subtitle">
        {trip.destination} · {trip.startDate} to {trip.endDate}
      </div>

      {/* Main layout */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl mx-auto w-full">
        {/* Sidebar */}
        <aside className="no-print w-full md:w-48 shrink-0 border-r border-border bg-background p-4">
          <DaySidebar
            days={trip.days}
            activeDay={activeDay}
            onSelectDay={setActiveDay}
            onAddDay={handleAddDay}
            collaborators={collaborators}
          />
        </aside>

        {/* Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6">
          {/* Day header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-6 border-b border-border">
            <div>
              <h2 className="font-display text-2xl font-medium tracking-tight text-foreground">
                {currentDay?.label || "Day"}
              </h2>
              {currentDay?.date && (
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted mt-1">
                  {new Date(currentDay.date + "T00:00:00").toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              )}
            </div>

            <div className="no-print flex items-center gap-3 self-end sm:self-auto">
              {/* View Switcher */}
              <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => setViewMode("timeline")}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === "timeline"
                      ? "bg-surface-hover text-foreground border border-border-strong"
                      : "text-muted hover:text-foreground border border-transparent"
                  }`}
                >
                  Timeline
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === "table"
                      ? "bg-surface-hover text-foreground border border-border-strong"
                      : "text-muted hover:text-foreground border border-transparent"
                  }`}
                >
                  Table View
                </button>
              </div>

              <button
                onClick={openAdd}
                id="add-activity-btn"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold
                  text-[#0e0e0d] bg-accent hover:bg-accent-hover active:scale-[0.99]
                  transition-colors cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Activity</span>
              </button>
            </div>
          </div>

          {/* On-Screen Active Day View (Hidden when printing) */}
          <div className="no-print flex-1 flex flex-col">
            {viewMode === "timeline" && (
              <Timeline
                activities={currentDay?.activities || []}
                onEdit={openEdit}
                onDelete={handleDeleteActivity}
                onReorder={handleReorder}
                onAddClick={openAdd}
                dayLabel={currentDay?.label}
              />
            )}

            {viewMode === "table" && (
              <div
                tabIndex={0}
                role="region"
                aria-label={`${currentDay?.label || "Day"} itinerary table`}
                className="border border-border rounded-lg overflow-x-auto bg-surface animate-fade-in focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <table className="w-full border-collapse text-left text-xs text-foreground">
                  <thead className="sticky top-0 z-10 bg-surface-hover border-b border-border">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider font-medium w-32 text-muted">
                        Time
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider font-medium w-28 text-muted">
                        Category
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider font-medium text-muted">
                        Place / Stop
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider font-medium w-52 text-muted">
                        Address
                      </th>
                      <th scope="col" className="px-3 py-3 w-20 text-right text-muted">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(!currentDay?.activities || currentDay.activities.length === 0) ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-muted">
                          No activities planned for this day.
                        </td>
                      </tr>
                    ) : (
                      currentDay.activities.map((act) => {
                        const timeStr = act.timeStart
                          ? `${formatTimeDisplay(act.timeStart)}${act.timeEnd ? ` - ${formatTimeDisplay(act.timeEnd)}` : ""}`
                          : "FLEXIBLE";
                        const linkUrl = act.sourceUrl || act.mapsLink;
                        const catStyle = getCategoryStyle(act.category);
                        const cleanTitle = sanitizeActivityTitle(act.title) || "Untitled";
                        const rawAddr = (act.address || "").trim();
                        const displayAddr =
                          rawAddr && rawAddr.toLowerCase() !== cleanTitle.toLowerCase()
                            ? rawAddr
                            : "-";

                        return (
                          <tr
                            key={act.id}
                            className="group hover:bg-surface-hover transition-colors align-top"
                          >
                            <td className="px-4 py-3 font-mono text-[11px] text-muted whitespace-nowrap tabular-nums">
                              {timeStr}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-border bg-background text-muted">
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: catStyle.dot }}
                                  aria-hidden="true"
                                />
                                {catStyle.label}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium text-foreground text-sm">
                                  {cleanTitle}
                                </span>
                                {linkUrl && (
                                  <a
                                    href={linkUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded
                                      text-muted hover:text-foreground bg-background hover:bg-surface-hover
                                      border border-border transition-colors"
                                  >
                                    <ArrowUpRight size={11} />
                                    <span>{getLinkLabel(linkUrl)}</span>
                                  </a>
                                )}
                              </div>

                              {act.activityTitle && (
                                <div className="text-muted text-xs mt-1">
                                  {act.activityTitle}
                                </div>
                              )}

                              {act.notes && (
                                <div className="text-muted/80 text-xs mt-1 italic">
                                  {act.notes}
                                </div>
                              )}

                              {act.alternates && act.alternates.length > 0 && (
                                <div className="mt-2 pl-3 border-l border-border space-y-1">
                                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                                    <GitBranch size={9} />
                                    Alternates
                                  </span>
                                  {act.alternates.map((alt, aIdx) => (
                                    <div key={aIdx} className="flex flex-wrap items-center gap-2 text-xs">
                                      <span className="font-medium text-foreground">
                                        {sanitizeActivityTitle(alt.title) || "Untitled"}
                                      </span>
                                      {alt.activityTitle && (
                                        <span className="text-muted">/ {alt.activityTitle}</span>
                                      )}
                                      {alt.sourceUrl && (
                                        <a
                                          href={alt.sourceUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => e.stopPropagation()}
                                          className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded
                                            text-muted hover:text-foreground bg-background hover:bg-surface-hover
                                            border border-border transition-colors"
                                        >
                                          <ArrowUpRight size={10} />
                                          <span>{getLinkLabel(alt.sourceUrl)}</span>
                                        </a>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-muted text-xs">
                              {displayAddr}
                            </td>
                            <td className="px-3 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => openEdit(act)}
                                  title="Edit activity"
                                  aria-label={`Edit ${cleanTitle}`}
                                  className="p-1.5 rounded-md text-muted hover:text-foreground hover:bg-background transition-colors cursor-pointer"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteActivity(act.id)}
                                  title="Delete activity"
                                  aria-label={`Delete ${cleanTitle}`}
                                  className="p-1.5 rounded-md text-muted hover:text-[#d995a3] hover:bg-[#c47a8a]/10 transition-colors cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Print-only Canvas (Shown only during printing) */}
          <div className={`hidden print:block print-canvas ${
            printTextSize === "small"
              ? "print:text-xs"
              : printTextSize === "large"
              ? "print:text-base"
              : "print:text-sm"
          }`}>
            
            {/* Print Timeline View (Regular View layout - prints all days) */}
            {printLayout === "regular" && (
              <div className="space-y-6">
                {trip.days.map((day) => {
                  const dateStr = day.date
                    ? new Date(day.date + "T00:00:00").toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : "";
                  const dayLabel = `${day.label}${dateStr ? ` (${dateStr})` : ""}`;
                  
                  return (
                    <div key={day.label} className="print-day-section break-inside-avoid">
                      <h3 className="text-base font-bold text-slate-800 mb-3 border-b pb-1">
                        {dayLabel}
                      </h3>
                      {(!day.activities || day.activities.length === 0) ? (
                        <p className="text-xs text-slate-500 italic pl-4">No activities planned.</p>
                      ) : (
                        <div className="flex flex-col gap-3">
                          {day.activities.map((act) => (
                            <ActivityPill
                              key={act.id}
                              activity={act}
                              onEdit={null}
                              onDelete={null}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Print Table View (Table View layout - prints all days) */}
            {printLayout === "table" && (
              <div className="mt-6">
                <div className="text-base font-bold text-slate-800 mb-3 border-b pb-1">
                  Itinerary Matrix
                </div>
                <table className="w-full border-collapse border border-slate-300 text-left text-xs text-slate-800">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 px-3 py-2 font-semibold w-28">Day</th>
                      <th className="border border-slate-300 px-3 py-2 font-semibold w-24">Time</th>
                      <th className="border border-slate-300 px-3 py-2 font-semibold w-24">Activity</th>
                      <th className="border border-slate-300 px-3 py-2 font-semibold">Place to Visit/POI</th>
                      <th className="border border-slate-300 px-3 py-2 font-semibold w-48">Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trip.days.map((day) => {
                      const dateStr = day.date
                        ? new Date(day.date + "T00:00:00").toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })
                        : "";
                      const dayLabel = `${day.label}${dateStr ? ` (${dateStr})` : ""}`;

                      if (!day.activities || day.activities.length === 0) {
                        return (
                          <tr key={day.label}>
                            <td className="border border-slate-300 px-3 py-2 font-bold bg-slate-50">{dayLabel}</td>
                            <td className="border border-slate-300 px-3 py-2">Flexible</td>
                            <td className="border border-slate-300 px-3 py-2">—</td>
                            <td className="border border-slate-300 px-3 py-2 italic text-slate-500">No activities planned.</td>
                            <td className="border border-slate-300 px-3 py-2">—</td>
                          </tr>
                        );
                      }

                      return day.activities.map((act, actIdx) => {
                        const timeStr = act.timeStart
                          ? `${act.timeStart}${act.timeEnd ? ` - ${act.timeEnd}` : ""}`
                          : "Flexible";
                        const linkUrl = !hideLinksInTable ? (act.sourceUrl || act.mapsLink) : null;

                        return (
                          <tr key={act.id}>
                            {actIdx === 0 && (
                              <td
                                rowSpan={day.activities.length}
                                className="border border-slate-300 px-3 py-2 font-bold bg-slate-50 text-slate-900"
                                style={{ verticalAlign: "middle" }}
                              >
                                {dayLabel}
                              </td>
                            )}
                            <td className="border border-slate-300 px-3 py-2 font-semibold">{timeStr}</td>
                            <td className="border border-slate-300 px-3 py-2 text-slate-700">
                              <span className="font-semibold text-slate-600 uppercase text-[10px]">
                                {act.category || "Misc"}
                              </span>
                            </td>
                            <td className="border border-slate-300 px-3 py-2">
                              <div className="font-semibold text-slate-950">{act.title || "Untitled"}</div>
                              
                              {/* Primary Link: Below the Title, but above notes & alternates */}
                              {linkUrl && (
                                <div className="break-all font-mono text-[9px] text-slate-400 mt-1">
                                  {linkUrl}
                                </div>
                              )}

                              {act.activityTitle && (
                                <div className="text-slate-600 mt-0.5 text-[11px]">{act.activityTitle}</div>
                              )}
                              
                              {act.notes && (
                                <div className="text-slate-500 mt-0.5 text-[10px] italic">Note: {act.notes}</div>
                              )}
                              
                              {/* Alternates: Move below primary link and notes */}
                              {act.alternates && act.alternates.length > 0 && (
                                <div className="mt-1.5 pl-2 border-l-2 border-slate-200 space-y-1">
                                  <span className="text-[9px] uppercase font-bold text-slate-500">Alternates:</span>
                                  {act.alternates.map((alt, idx) => (
                                    <div key={idx} className="text-[10px] text-slate-700">
                                      <span className="font-medium text-slate-900">{alt.title}</span>
                                      {alt.activityTitle && <span> — {alt.activityTitle}</span>}
                                      {alt.sourceUrl && !hideLinksInTable && (
                                        <div className="text-[9px] text-slate-400 break-all font-mono">{alt.sourceUrl}</div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="border border-slate-300 px-3 py-2 text-slate-700">{act.address || "—"}</td>
                          </tr>
                        );
                      });
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Activity Modal */}
      <ActivityModal
        isOpen={showActivityModal}
        onClose={() => {
          setShowActivityModal(false);
          setEditingActivity(null);
        }}
        onSubmit={handleActivitySubmit}
        editingActivity={editingActivity}
      />

      {/* Print Configuration Modal */}
      <PrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        onPrintConfirm={(layout, size, hideLinks) => {
          setPrintLayout(layout);
          setPrintTextSize(size);
          setHideLinksInTable(hideLinks);
          setIsPrinting(true);
          setShowPrintModal(false);
          
          setTimeout(() => {
            window.print();
          }, 150);
        }}
        onExportDocx={(layout, hideLinks) => {
          exportToDocx(trip, layout, hideLinks);
        }}
      />

      {/* Dynamic print style scaling */}
      {isPrinting && (
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body {
              background: white !important;
              color: black !important;
            }
            .print-canvas {
              font-size: ${printTextSize === "small" ? "10px" : printTextSize === "large" ? "15px" : "12px"} !important;
            }
            .print-canvas th, .print-canvas td, .print-canvas p, .print-canvas div, .print-canvas span, .print-canvas a {
              font-size: 1em !important;
            }
            .print-canvas h1, .print-canvas h2, .print-canvas h3, .print-canvas h4 {
              font-size: 1.25em !important;
            }
          }
        `}} />
      )}
      {/* Collaborator Live Cursors Overlay */}
      <div className="no-print pointer-events-none fixed inset-0 z-50 overflow-hidden">
        {collaborators.map((c) => {
          if (!c.cursor) return null;
          return (
            <div
              key={c.id}
              className="absolute transition-all duration-100 ease-out pointer-events-none"
              style={{
                left: `${c.cursor.x}vw`,
                top: `${c.cursor.y}vh`,
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                style={{ transform: "rotate(-10deg)" }}
              >
                <path
                  d="M5.65376 12.3825L19.56 5.00223C20.4804 4.51314 21.5005 5.51737 21.0305 6.4462L13.8966 20.573C13.4116 21.5177 12.0617 21.4111 11.7242 20.4025L9.67385 14.2882L3.62688 12.1887C2.62512 11.8409 2.5312 10.4729 3.48169 9.99222L5.65376 12.3825Z"
                  fill={c.color}
                  stroke="white"
                  strokeWidth="2"
                />
              </svg>
              <span
                className="absolute left-3.5 top-3.5 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-md text-white select-none whitespace-nowrap animate-fade-in"
                style={{ backgroundColor: c.color }}
              >
                {c.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function TripPage() {
  return (
    <ToastProvider>
      <TripView />
    </ToastProvider>
  );
}

// ─── Export to Word DOCX Helper ────────────────────────────────────
const exportToDocx = async (tripData, layout, hideLinks) => {
  try {
    const {
      Document,
      Packer,
      Paragraph,
      TextRun,
      Table,
      TableRow,
      TableCell,
      WidthType,
      BorderStyle,
      VerticalMergeType,
      ExternalHyperlink,
      HeadingLevel,
    } = await import("docx");

    const sections = [];

    // Helper for cell margins (padding in DXA: 1 dxa = 1/20 pt)
    const defaultCellMargins = {
      top: 120,
      bottom: 120,
      left: 150,
      right: 150,
    };

    // Helper for borders
    const defaultBorders = {
      top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      left: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
    };

    // Helper to format url hyperlink
    const makeHyperlink = (url) => {
      return new ExternalHyperlink({
        children: [
          new TextRun({
            text: url,
            color: "2563EB",
            underline: {},
            style: "Hyperlink",
            size: 16,
          }),
        ],
        link: url,
      });
    };

    if (layout === "table") {
      // TABLE GRID STYLE
      const tableRows = [];

      // 1. Header row
      tableRows.push(
        new TableRow({
          children: [
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: "Day", bold: true, color: "1E293B", size: 18 })] })],
              backgroundColor: "F1F5F9",
              margins: defaultCellMargins,
              borders: defaultBorders,
              width: { size: 1600, type: WidthType.DXA },
            }),
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: "Time", bold: true, color: "1E293B", size: 18 })] })],
              backgroundColor: "F1F5F9",
              margins: defaultCellMargins,
              borders: defaultBorders,
              width: { size: 1400, type: WidthType.DXA },
            }),
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: "Activity", bold: true, color: "1E293B", size: 18 })] })],
              backgroundColor: "F1F5F9",
              margins: defaultCellMargins,
              borders: defaultBorders,
              width: { size: 1200, type: WidthType.DXA },
            }),
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: "Place to Visit/POI", bold: true, color: "1E293B", size: 18 })] })],
              backgroundColor: "F1F5F9",
              margins: defaultCellMargins,
              borders: defaultBorders,
              width: { size: 4800, type: WidthType.DXA },
            }),
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: "Address", bold: true, color: "1E293B", size: 18 })] })],
              backgroundColor: "F1F5F9",
              margins: defaultCellMargins,
              borders: defaultBorders,
              width: { size: 2200, type: WidthType.DXA },
            }),
          ],
        })
      );

      // 2. Loop through days and activities
      tripData.days.forEach((day) => {
        const formattedDate = new Date(day.date + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          weekday: "short",
        });
        const dayLabel = `${day.label}\n(${formattedDate})`;

        const acts = day.activities || [];
        if (acts.length === 0) {
          tableRows.push(
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: dayLabel, bold: true, color: "1E293B", size: 18 })] })],
                  backgroundColor: "F8FAFC",
                  margins: defaultCellMargins,
                  borders: defaultBorders,
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "Flexible", color: "64748B", size: 18 })] })],
                  margins: defaultCellMargins,
                  borders: defaultBorders,
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "—", color: "64748B", size: 18 })] })],
                  margins: defaultCellMargins,
                  borders: defaultBorders,
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "No activities planned", italics: true, color: "64748B", size: 18 })] })],
                  margins: defaultCellMargins,
                  borders: defaultBorders,
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "—", color: "64748B", size: 18 })] })],
                  margins: defaultCellMargins,
                  borders: defaultBorders,
                }),
              ],
            })
          );
        } else {
          acts.forEach((act, actIdx) => {
            const timeStr = act.timeStart
              ? `${act.timeStart}${act.timeEnd ? ` - ${act.timeEnd}` : ""}`
              : "Flexible";

            const linkUrl = !hideLinks ? (act.sourceUrl || act.mapsLink) : null;

            // Place to Visit / POI Cell Paragraphs
            const poiChildren = [];

            // Title
            poiChildren.push(
              new Paragraph({
                children: [new TextRun({ text: act.title || "Untitled", bold: true, color: "0F172A", size: 20 })],
              })
            );

            // Primary Link: Below the Title, but above notes & alternates
            if (linkUrl) {
              poiChildren.push(
                new Paragraph({
                  children: [makeHyperlink(linkUrl)],
                  spacing: { before: 80 },
                })
              );
            }

            // Subtitle / Activity Title
            if (act.activityTitle) {
              poiChildren.push(
                new Paragraph({
                  children: [new TextRun({ text: act.activityTitle, color: "475569", size: 18 })],
                  spacing: { before: 60 },
                })
              );
            }

            // Notes
            if (act.notes) {
              poiChildren.push(
                new Paragraph({
                  children: [
                    new TextRun({ text: "Note: ", bold: true, color: "475569", size: 18 }),
                    new TextRun({ text: act.notes, italics: true, color: "475569", size: 18 }),
                  ],
                  spacing: { before: 60 },
                })
              );
            }

            // Alternates: Move below primary link and notes
            if (act.alternates && act.alternates.length > 0) {
              poiChildren.push(
                new Paragraph({
                  children: [new TextRun({ text: "Alternates:", bold: true, color: "64748B", size: 16 })],
                  spacing: { before: 120 },
                })
              );

              act.alternates.forEach((alt) => {
                const altTextChildren = [
                  new TextRun({ text: `• ${alt.title || "Untitled Option"}`, bold: true, color: "334155", size: 18 }),
                ];
                if (alt.activityTitle) {
                  altTextChildren.push(
                    new TextRun({ text: ` — ${alt.activityTitle}`, color: "64748B", size: 18 })
                  );
                }
                poiChildren.push(
                  new Paragraph({
                    children: altTextChildren,
                    spacing: { before: 40 },
                  })
                );

                if (alt.sourceUrl && !hideLinks) {
                  poiChildren.push(
                    new Paragraph({
                      children: [makeHyperlink(alt.sourceUrl)],
                      indent: { left: 240 },
                      spacing: { before: 20 },
                    })
                  );
                }
              });
            }

            // Add Table Row
            tableRows.push(
              new TableRow({
                children: [
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: dayLabel, bold: true, color: "1E293B", size: 18 })] })],
                    backgroundColor: "F8FAFC",
                    margins: defaultCellMargins,
                    borders: defaultBorders,
                    verticalMerge: actIdx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
                  }),
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: timeStr, bold: true, color: "334155", size: 18 })] })],
                    margins: defaultCellMargins,
                    borders: defaultBorders,
                  }),
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: act.category || "Misc", color: "475569", size: 18 })] })],
                    margins: defaultCellMargins,
                    borders: defaultBorders,
                  }),
                  new TableCell({
                    children: poiChildren,
                    margins: defaultCellMargins,
                    borders: defaultBorders,
                  }),
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: act.address || "—", color: "334155", size: 18 })] })],
                    margins: defaultCellMargins,
                    borders: defaultBorders,
                  }),
                ],
              })
            );
          });
        }
      });

      // Assemble sections
      sections.push({
        properties: {},
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: `${tripData.title} Itinerary`, bold: true, color: "2563EB", size: 40 }),
            ],
            spacing: { after: 120 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Destination: ${tripData.destination || "Various"}`, color: "475569", size: 22 }),
              new TextRun({ text: `  |  Dates: ${tripData.startDate} to ${tripData.endDate}`, color: "475569", size: 22 }),
            ],
            spacing: { after: 240 },
          }),
          new Table({
            rows: tableRows,
            width: {
              size: 11200, // total width
              type: WidthType.DXA,
            },
          }),
        ],
      });
    } else {
      // REGULAR VIEW (TIMELINE LIST) STYLE
      const timelineChildren = [
        new Paragraph({
          children: [
            new TextRun({ text: `${tripData.title} Itinerary`, bold: true, color: "2563EB", size: 40 }),
          ],
          spacing: { after: 120 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `Destination: ${tripData.destination || "Various"}`, color: "475569", size: 22 }),
            new TextRun({ text: `  |  Dates: ${tripData.startDate} to ${tripData.endDate}`, color: "475569", size: 22 }),
          ],
          spacing: { after: 360 },
        }),
      ];

      tripData.days.forEach((day) => {
        const formattedDate = new Date(day.date + "T00:00:00").toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          weekday: "short",
        });
        const dayLabel = `${day.label} (${formattedDate})`;

        // Day Heading
        timelineChildren.push(
          new Paragraph({
            children: [new TextRun({ text: dayLabel, bold: true, color: "1E293B", size: 28 })],
            spacing: { before: 360, after: 120 },
            heading: HeadingLevel.HEADING_2,
          })
        );

        const acts = day.activities || [];
        if (acts.length === 0) {
          timelineChildren.push(
            new Paragraph({
              children: [new TextRun({ text: "No activities planned.", italics: true, color: "64748B", size: 18 })],
              spacing: { after: 120 },
            })
          );
        } else {
          acts.forEach((act) => {
            const timeStr = act.timeStart
              ? `${act.timeStart}${act.timeEnd ? ` - ${act.timeEnd}` : ""}`
              : "Flexible";

            const linkUrl = !hideLinks ? (act.sourceUrl || act.mapsLink) : null;

            // Activity Item Card / Paragraphs
            // Time, Category, Title
            timelineChildren.push(
              new Paragraph({
                children: [
                  new TextRun({ text: `[${timeStr}] `, bold: true, color: "2563EB", size: 19 }),
                  new TextRun({ text: `(${act.category || "Misc"}) `, color: "64748B", size: 18 }),
                  new TextRun({ text: act.title || "Untitled", bold: true, color: "0F172A", size: 20 }),
                ],
                spacing: { before: 180 },
              })
            );

            // Subtitle
            if (act.activityTitle) {
              timelineChildren.push(
                new Paragraph({
                  children: [new TextRun({ text: act.activityTitle, color: "475569", size: 18 })],
                  indent: { left: 400 },
                  spacing: { before: 40 },
                })
              );
            }

            // Primary Link: Below the Title, above notes & alternates
            if (linkUrl) {
              timelineChildren.push(
                new Paragraph({
                  children: [makeHyperlink(linkUrl)],
                  indent: { left: 400 },
                  spacing: { before: 40 },
                })
              );
            }

            // Notes
            if (act.notes) {
              timelineChildren.push(
                new Paragraph({
                  children: [
                    new TextRun({ text: "Note: ", bold: true, color: "475569", size: 18 }),
                    new TextRun({ text: act.notes, italics: true, color: "475569", size: 18 }),
                  ],
                  indent: { left: 400 },
                  spacing: { before: 40 },
                })
              );
            }

            // Address
            if (act.address) {
              timelineChildren.push(
                new Paragraph({
                  children: [
                    new TextRun({ text: "Address: ", bold: true, color: "64748B", size: 17 }),
                    new TextRun({ text: act.address, color: "475569", size: 17 }),
                  ],
                  indent: { left: 400 },
                  spacing: { before: 40 },
                })
              );
            }

            // Alternates
            if (act.alternates && act.alternates.length > 0) {
              timelineChildren.push(
                new Paragraph({
                  children: [new TextRun({ text: "Alternates:", bold: true, color: "64748B", size: 17 })],
                  indent: { left: 400 },
                  spacing: { before: 80 },
                })
              );

              act.alternates.forEach((alt) => {
                const altTextChildren = [
                  new TextRun({ text: `• ${alt.title || "Untitled Option"}`, bold: true, color: "334155", size: 18 }),
                ];
                if (alt.activityTitle) {
                  altTextChildren.push(
                    new TextRun({ text: ` — ${alt.activityTitle}`, color: "64748B", size: 18 })
                  );
                }
                timelineChildren.push(
                  new Paragraph({
                    children: altTextChildren,
                    indent: { left: 600 },
                    spacing: { before: 40 },
                  })
                );

                if (alt.sourceUrl && !hideLinks) {
                  timelineChildren.push(
                    new Paragraph({
                      children: [makeHyperlink(alt.sourceUrl)],
                      indent: { left: 800 },
                      spacing: { before: 20 },
                    })
                  );
                }
              });
            }
          });
        }
      });

      sections.push({
        properties: {},
        children: timelineChildren,
      });
    }

    const doc = new Document({
      sections,
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tripData.title.replace(/\s+/g, "_")}_Itinerary.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Failed to generate docx", err);
    alert("Failed to export DOCX. Check console for details.");
  }
};
