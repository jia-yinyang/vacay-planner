import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const DATA_PATH = path.join(process.cwd(), "data", "trips.json");

function ensureDataDir() {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(DATA_PATH, JSON.stringify({ trips: [] }, null, 2));
  }
}

function readData() {
  ensureDataDir();
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw);
}

function writeData(data) {
  ensureDataDir();
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

// ─── Trip CRUD ───────────────────────────────────────────────

export function getTrips() {
  const data = readData();
  return data.trips.map((t) => ({
    id: t.id,
    title: t.title,
    destination: t.destination,
    startDate: t.startDate,
    endDate: t.endDate,
    coverColor: t.coverColor,
    dayCount: t.days.length,
    activityCount: t.days.reduce((sum, d) => sum + d.activities.length, 0),
  }));
}

export function getTripById(id) {
  const data = readData();
  return data.trips.find((t) => t.id === id) || null;
}

export function createTrip({ title, destination, startDate, endDate, coverColor }) {
  const data = readData();

  // Generate days from date range
  const days = [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  let dayNum = 1;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    days.push({
      label: `Day ${dayNum}`,
      date: d.toISOString().split("T")[0],
      activities: [],
    });
    dayNum++;
  }

  const trip = {
    id: uuidv4(),
    title,
    destination,
    startDate,
    endDate,
    coverColor: coverColor || "#6366f1",
    days,
  };

  data.trips.push(trip);
  writeData(data);
  return trip;
}

export function updateTrip(id, updates) {
  const data = readData();
  const idx = data.trips.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  // If dates changed, rebuild the days array while preserving existing activities
  if (updates.startDate && updates.endDate) {
    const oldDays = data.trips[idx].days;
    const newDays = [];
    const start = new Date(updates.startDate);
    const end = new Date(updates.endDate);
    let dayNum = 1;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0];
      const existing = oldDays.find((od) => od.date === dateStr);
      newDays.push(
        existing || { label: `Day ${dayNum}`, date: dateStr, activities: [] }
      );
      dayNum++;
    }
    // Re-label
    newDays.forEach((day, i) => (day.label = `Day ${i + 1}`));
    updates.days = newDays;
  }

  data.trips[idx] = { ...data.trips[idx], ...updates };
  writeData(data);
  return data.trips[idx];
}

export function deleteTrip(id) {
  const data = readData();
  data.trips = data.trips.filter((t) => t.id !== id);
  writeData(data);
  return true;
}

// ─── Activity CRUD ───────────────────────────────────────────

export function addActivity(tripId, dayIndex, activity) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  const act = {
    id: uuidv4(),
    category: activity.category || "POI",
    title: activity.title || "",
    activityTitle: activity.activityTitle || "",
    timeStart: activity.timeStart || "",
    timeEnd: activity.timeEnd || "",
    address: activity.address || "",
    mapsLink: activity.mapsLink || "",
    sourceUrl: activity.sourceUrl || "",
    notes: activity.notes || "",
    allTrailsData: activity.allTrailsData || null,
    alternates: activity.alternates || [],
  };

  trip.days[dayIndex].activities.push(act);
  writeData(data);
  return act;
}

export function updateActivity(tripId, dayIndex, activityId, updates) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  const activities = trip.days[dayIndex].activities;
  const idx = activities.findIndex((a) => a.id === activityId);
  if (idx === -1) return null;

  activities[idx] = { ...activities[idx], ...updates };
  writeData(data);
  return activities[idx];
}

export function deleteActivity(tripId, dayIndex, activityId) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  trip.days[dayIndex].activities = trip.days[dayIndex].activities.filter(
    (a) => a.id !== activityId
  );
  writeData(data);
  return true;
}

export function reorderActivities(tripId, dayIndex, orderedIds) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  const activities = trip.days[dayIndex].activities;
  const reordered = orderedIds
    .map((id) => activities.find((a) => a.id === id))
    .filter(Boolean);

  trip.days[dayIndex].activities = reordered;
  writeData(data);
  return reordered;
}

export function addDay(tripId) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip) return null;

  const lastDay = trip.days[trip.days.length - 1];
  let newDate = "";
  if (lastDay && lastDay.date) {
    const d = new Date(lastDay.date);
    d.setDate(d.getDate() + 1);
    newDate = d.toISOString().split("T")[0];
  }

  const day = {
    label: `Day ${trip.days.length + 1}`,
    date: newDate,
    activities: [],
  };

  trip.days.push(day);

  // Update endDate
  if (newDate) {
    trip.endDate = newDate;
  }

  writeData(data);
  return trip;
}
