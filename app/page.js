"use client";

import { useState, useEffect } from "react";
import { Plus, Compass, Loader2 } from "lucide-react";
import TripCard from "./components/TripCard";
import NewTripModal from "./components/NewTripModal";
import { ToastProvider } from "./components/Toast";
import { useRouter } from "next/navigation";

function Dashboard() {
  const router = useRouter();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchTrips = async () => {
    try {
      const res = await fetch("/api/trips");
      const data = await res.json();
      setTrips(data);
    } catch (err) {
      console.error("Failed to fetch trips:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const handleTripCreated = () => {
    fetchTrips();
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="no-print border-b border-border bg-surface/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center">
              <Compass size={20} className="text-accent" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">Voyage</h1>
              <p className="text-xs text-muted">Local Vacation Planner</p>
            </div>
          </div>

          <button
            onClick={() => setShowModal(true)}
            id="new-trip-btn"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold
              text-white bg-accent hover:bg-accent-hover transition-all duration-200
              hover:shadow-[0_4px_20px_rgba(99,102,241,0.3)]"
          >
            <Plus size={16} />
            New Trip
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        {loading ? (
          /* Loading skeletons */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl overflow-hidden">
                <div className="skeleton h-2 w-full" />
                <div className="bg-surface p-5 space-y-3">
                  <div className="skeleton h-5 w-3/4" />
                  <div className="skeleton h-4 w-1/2" />
                  <div className="skeleton h-4 w-2/3" />
                  <div className="skeleton h-6 w-1/3 mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : trips.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center text-center py-24 animate-fade-in">
            <div className="w-20 h-20 rounded-3xl bg-accent/10 flex items-center justify-center mb-6">
              <Compass size={36} className="text-accent" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">
              Plan Your Next Adventure
            </h2>
            <p className="text-muted max-w-sm mb-8">
              Create your first trip to start building beautiful, organized itineraries.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold
                text-white bg-accent hover:bg-accent-hover transition-all duration-200
                hover:shadow-[0_4px_20px_rgba(99,102,241,0.3)]"
            >
              <Plus size={16} />
              Create Your First Trip
            </button>
          </div>
        ) : (
          /* Trip grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
            {trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                onClick={() => router.push(`/trip/${trip.id}`)}
              />
            ))}

            {/* Add trip card */}
            <button
              onClick={() => setShowModal(true)}
              className="group flex flex-col items-center justify-center gap-3 p-8
                rounded-2xl border-2 border-dashed border-border text-muted
                hover:border-accent/40 hover:text-accent hover:bg-accent/5
                transition-all duration-200 min-h-[180px]"
            >
              <Plus size={24} className="group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium">Add Trip</span>
            </button>
          </div>
        )}
      </main>

      <NewTripModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreated={handleTripCreated}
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
